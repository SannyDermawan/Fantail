use {
    anchor_lang::{
        prelude::{Clock, Pubkey},
        solana_program::{instruction::Instruction, program_pack::Pack, system_program},
        AccountDeserialize, InstructionData, ToAccountMetas,
    },
    anchor_spl::token::spl_token,
    fantail::{Season, SquadCommit, SEASON_SEED, SQUAD_SEED, TRANSFER_DELAY, VAULT_SEED},
    litesvm::LiteSVM,
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
};

const SOL: u64 = 1_000_000_000;
const T0: i64 = 1_000_000;
const LOCK: i64 = T0 + 600;
const END: i64 = LOCK + 7 * 24 * 3600;

struct Env {
    svm: LiteSVM,
    auth: Keypair,
}

fn setup() -> Env {
    let mut svm = LiteSVM::new();
    let bytes = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/fantail.so"));
    svm.add_program(fantail::id(), bytes).unwrap();
    let auth = Keypair::new();
    svm.airdrop(&auth.pubkey(), 10 * SOL).unwrap();
    set_time(&mut svm, T0);
    Env { svm, auth }
}

fn set_time(svm: &mut LiteSVM, t: i64) {
    let mut clock: Clock = svm.get_sysvar();
    clock.unix_timestamp = t;
    svm.set_sysvar(&clock);
}

fn send(svm: &mut LiteSVM, ix: Instruction, signers: &[&Keypair]) -> Result<(), String> {
    svm.expire_blockhash();
    let bh = svm.latest_blockhash();
    let msg = Message::new_with_blockhash(&[ix], Some(&signers[0].pubkey()), &bh);
    let tx = VersionedTransaction::try_new(VersionedMessage::Legacy(msg), signers).unwrap();
    svm.send_transaction(tx).map(|_| ()).map_err(|e| format!("{:?}", e.err))
}

fn season_pda(id: u64) -> Pubkey {
    Pubkey::find_program_address(&[SEASON_SEED, &id.to_le_bytes()], &fantail::id()).0
}
fn squad_pda(season: &Pubkey, manager: &Pubkey) -> Pubkey {
    Pubkey::find_program_address(&[SQUAD_SEED, season.as_ref(), manager.as_ref()], &fantail::id()).0
}
fn vault_pda(season: &Pubkey) -> Pubkey {
    Pubkey::find_program_address(&[VAULT_SEED, season.as_ref()], &fantail::id()).0
}

fn create_season(e: &mut Env, id: u64) -> Pubkey {
    let season = season_pda(id);
    let ix = Instruction::new_with_bytes(
        fantail::id(),
        &fantail::instruction::CreateSeason { season_id: id, lock_ts: LOCK, end_ts: END }.data(),
        fantail::accounts::CreateSeason { authority: e.auth.pubkey(), season, system_program: system_program::ID }.to_account_metas(None),
    );
    let auth = e.auth.insecure_clone();
    send(&mut e.svm, ix, &[&auth]).unwrap();
    season
}

fn commit_ix(manager: &Pubkey, season: Pubkey, hash: [u8; 32]) -> Instruction {
    Instruction::new_with_bytes(
        fantail::id(),
        &fantail::instruction::CommitSquad { squad_hash: hash }.data(),
        fantail::accounts::CommitSquad { manager: *manager, season, squad: squad_pda(&season, manager), system_program: system_program::ID }
            .to_account_metas(None),
    )
}

fn transfer_ix(manager: &Pubkey, season: Pubkey, hash: [u8; 32]) -> Instruction {
    Instruction::new_with_bytes(
        fantail::id(),
        &fantail::instruction::TransferSquad { new_hash: hash }.data(),
        fantail::accounts::TransferSquad { manager: *manager, season, squad: squad_pda(&season, manager) }.to_account_metas(None),
    )
}

fn finalize_ix(auth: &Pubkey, season: Pubkey) -> Instruction {
    Instruction::new_with_bytes(
        fantail::id(),
        &fantail::instruction::Finalize { results_hash: [5; 32] }.data(),
        fantail::accounts::Finalize { authority: *auth, season }.to_account_metas(None),
    )
}

fn read<T: AccountDeserialize>(svm: &LiteSVM, key: &Pubkey) -> T {
    let acc = svm.get_account(key).unwrap();
    T::try_deserialize(&mut acc.data.as_slice()).unwrap()
}

fn manager(e: &mut Env) -> Keypair {
    let m = Keypair::new();
    e.svm.airdrop(&m.pubkey(), SOL).unwrap();
    m
}

// ---- SPL helpers: write mint and token accounts directly into the SVM ----

fn put_mint(svm: &mut LiteSVM, mint: &Pubkey, authority: &Pubkey) {
    let mut data = vec![0u8; spl_token::state::Mint::LEN];
    spl_token::state::Mint {
        mint_authority: Some(*authority).into(),
        supply: 1_000_000_000,
        decimals: 6,
        is_initialized: true,
        freeze_authority: None.into(),
    }
    .pack_into_slice(&mut data);
    svm.set_account(*mint, spl_account(data)).unwrap();
}

fn put_token(svm: &mut LiteSVM, key: &Pubkey, mint: &Pubkey, owner: &Pubkey, amount: u64) {
    let mut data = vec![0u8; spl_token::state::Account::LEN];
    spl_token::state::Account {
        mint: *mint,
        owner: *owner,
        amount,
        delegate: None.into(),
        state: spl_token::state::AccountState::Initialized,
        is_native: None.into(),
        delegated_amount: 0,
        close_authority: None.into(),
    }
    .pack_into_slice(&mut data);
    svm.set_account(*key, spl_account(data)).unwrap();
}

fn spl_account(data: Vec<u8>) -> solana_account::Account {
    solana_account::Account { lamports: 10 * SOL, data, owner: spl_token::ID, executable: false, rent_epoch: 0 }
}

fn token_amount(svm: &LiteSVM, key: &Pubkey) -> u64 {
    spl_token::state::Account::unpack(&svm.get_account(key).unwrap().data).unwrap().amount
}

struct Prize {
    mint: Pubkey,
    sponsor: Keypair,
    sponsor_token: Pubkey,
    winner_token: Pubkey,
}

fn prize(e: &mut Env) -> Prize {
    let mint = Pubkey::new_unique();
    let sponsor = manager(e);
    let sponsor_token = Pubkey::new_unique();
    let winner_token = Pubkey::new_unique();
    put_mint(&mut e.svm, &mint, &sponsor.pubkey());
    put_token(&mut e.svm, &sponsor_token, &mint, &sponsor.pubkey(), 1_000_000);
    put_token(&mut e.svm, &winner_token, &mint, &Pubkey::new_unique(), 0);
    Prize { mint, sponsor, sponsor_token, winner_token }
}

fn fund_ix(p: &Prize, season: Pubkey, amount: u64) -> Instruction {
    Instruction::new_with_bytes(
        fantail::id(),
        &fantail::instruction::FundPrize { amount }.data(),
        fantail::accounts::FundPrize {
            sponsor: p.sponsor.pubkey(),
            season,
            prize_mint: p.mint,
            sponsor_token: p.sponsor_token,
            vault: vault_pda(&season),
            token_program: spl_token::ID,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    )
}

fn pay_ix(auth: &Pubkey, p: &Prize, season: Pubkey, amount: u64) -> Instruction {
    Instruction::new_with_bytes(
        fantail::id(),
        &fantail::instruction::PayPrize { amount }.data(),
        fantail::accounts::PayPrize { authority: *auth, season, vault: vault_pda(&season), winner_token: p.winner_token, token_program: spl_token::ID }
            .to_account_metas(None),
    )
}

// ---------------- tests ----------------

#[test]
fn commit_before_lock_succeeds() {
    let mut e = setup();
    let season = create_season(&mut e, 1);
    let m = manager(&mut e);
    send(&mut e.svm, commit_ix(&m.pubkey(), season, [7; 32]), &[&m]).unwrap();
    let sq: SquadCommit = read(&e.svm, &squad_pda(&season, &m.pubkey()));
    assert_eq!(sq.squad_hash, [7; 32]);
    assert_eq!(sq.committed_at, T0);
    assert_eq!(read::<Season>(&e.svm, &season).squads, 1);
}

#[test]
fn commit_after_lock_fails() {
    let mut e = setup();
    let season = create_season(&mut e, 2);
    let m = manager(&mut e);
    set_time(&mut e.svm, LOCK);
    assert!(send(&mut e.svm, commit_ix(&m.pubkey(), season, [7; 32]), &[&m]).is_err());
}

#[test]
fn commit_twice_fails() {
    let mut e = setup();
    let season = create_season(&mut e, 3);
    let m = manager(&mut e);
    send(&mut e.svm, commit_ix(&m.pubkey(), season, [7; 32]), &[&m]).unwrap();
    assert!(send(&mut e.svm, commit_ix(&m.pubkey(), season, [8; 32]), &[&m]).is_err());
}

#[test]
fn transfer_window_and_second_transfer_fails() {
    let mut e = setup();
    let season = create_season(&mut e, 4);
    let m = manager(&mut e);
    send(&mut e.svm, commit_ix(&m.pubkey(), season, [7; 32]), &[&m]).unwrap();
    set_time(&mut e.svm, LOCK + TRANSFER_DELAY - 1);
    assert!(send(&mut e.svm, transfer_ix(&m.pubkey(), season, [8; 32]), &[&m]).is_err(), "too early");
    set_time(&mut e.svm, LOCK + TRANSFER_DELAY);
    send(&mut e.svm, transfer_ix(&m.pubkey(), season, [8; 32]), &[&m]).unwrap();
    assert_eq!(read::<SquadCommit>(&e.svm, &squad_pda(&season, &m.pubkey())).squad_hash, [8; 32]);
    assert!(send(&mut e.svm, transfer_ix(&m.pubkey(), season, [9; 32]), &[&m]).is_err(), "second transfer");
}

#[test]
fn finalize_before_end_fails() {
    let mut e = setup();
    let season = create_season(&mut e, 5);
    let auth = e.auth.insecure_clone();
    set_time(&mut e.svm, END - 1);
    assert!(send(&mut e.svm, finalize_ix(&auth.pubkey(), season), &[&auth]).is_err());
    set_time(&mut e.svm, END);
    send(&mut e.svm, finalize_ix(&auth.pubkey(), season), &[&auth]).unwrap();
    let s: Season = read(&e.svm, &season);
    assert!(s.finalized);
    assert_eq!(s.results_hash, [5; 32]);
}

#[test]
fn finalize_by_stranger_fails() {
    let mut e = setup();
    let season = create_season(&mut e, 6);
    let stranger = manager(&mut e);
    set_time(&mut e.svm, END);
    assert!(send(&mut e.svm, finalize_ix(&stranger.pubkey(), season), &[&stranger]).is_err());
}

#[test]
fn fund_then_pay_within_vault() {
    let mut e = setup();
    let season = create_season(&mut e, 7);
    let p = prize(&mut e);
    let auth = e.auth.insecure_clone();
    send(&mut e.svm, fund_ix(&p, season, 500_000), &[&p.sponsor]).unwrap();
    assert_eq!(token_amount(&e.svm, &vault_pda(&season)), 500_000);
    assert_eq!(read::<Season>(&e.svm, &season).funded, 500_000);

    // pay before finalize fails
    assert!(send(&mut e.svm, pay_ix(&auth.pubkey(), &p, season, 100_000), &[&auth]).is_err());

    set_time(&mut e.svm, END);
    send(&mut e.svm, finalize_ix(&auth.pubkey(), season), &[&auth]).unwrap();
    send(&mut e.svm, pay_ix(&auth.pubkey(), &p, season, 300_000), &[&auth]).unwrap();
    assert_eq!(token_amount(&e.svm, &p.winner_token), 300_000);

    // paying more than what is left fails
    assert!(send(&mut e.svm, pay_ix(&auth.pubkey(), &p, season, 200_001), &[&auth]).is_err());
    send(&mut e.svm, pay_ix(&auth.pubkey(), &p, season, 200_000), &[&auth]).unwrap();
    assert_eq!(read::<Season>(&e.svm, &season).paid, 500_000);
}

#[test]
fn pay_more_than_vault_fails() {
    let mut e = setup();
    let season = create_season(&mut e, 8);
    let p = prize(&mut e);
    let auth = e.auth.insecure_clone();
    send(&mut e.svm, fund_ix(&p, season, 1_000), &[&p.sponsor]).unwrap();
    set_time(&mut e.svm, END);
    send(&mut e.svm, finalize_ix(&auth.pubkey(), season), &[&auth]).unwrap();
    assert!(send(&mut e.svm, pay_ix(&auth.pubkey(), &p, season, 1_001), &[&auth]).is_err());
}
