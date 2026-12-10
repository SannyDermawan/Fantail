//! Fantail program (devnet).
//!
//! - A `Season` is created by the league authority with a lock time and an end time.
//! - Managers commit a hash of their squad before lock (`commit_squad`). The squad itself stays private
//!   until the season ends; the backend keeps the salt so the commitment can be proven afterwards.
//! - One transfer per season, allowed from lock + 2 days until the end (`transfer_squad`).
//! - Sponsors fund the prize into a vault owned by the season PDA (`fund_prize`). Players never pay.
//! - After the end the authority writes the hash of the final results (`finalize`) and pays winners from
//!   the vault (`pay_prize`), never more than what was funded.

use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

declare_id!("DaUTpxayNe54yjr67qFovZLThjtdPSx2ArXc1D1hA2j6");

pub const SEASON_SEED: &[u8] = b"season";
pub const SQUAD_SEED: &[u8] = b"squad";
pub const VAULT_SEED: &[u8] = b"vault";
pub const TRANSFER_DELAY: i64 = 2 * 24 * 3600;

#[program]
pub mod fantail {
    use super::*;

    pub fn create_season(ctx: Context<CreateSeason>, season_id: u64, lock_ts: i64, end_ts: i64) -> Result<()> {
        require!(lock_ts < end_ts, FantailError::BadTimes);
        let s = &mut ctx.accounts.season;
        s.season_id = season_id;
        s.authority = ctx.accounts.authority.key();
        s.sponsor = Pubkey::default();
        s.prize_mint = Pubkey::default();
        s.lock_ts = lock_ts;
        s.end_ts = end_ts;
        s.results_hash = [0; 32];
        s.finalized = false;
        s.funded = 0;
        s.paid = 0;
        s.squads = 0;
        s.bump = ctx.bumps.season;
        Ok(())
    }

    pub fn fund_prize(ctx: Context<FundPrize>, amount: u64) -> Result<()> {
        require!(amount > 0, FantailError::ZeroAmount);
        let s = &mut ctx.accounts.season;
        require!(!s.finalized, FantailError::AlreadyFinalized);
        let mint = ctx.accounts.prize_mint.key();
        if s.prize_mint == Pubkey::default() {
            s.prize_mint = mint;
            s.sponsor = ctx.accounts.sponsor.key();
        }
        require_keys_eq!(s.prize_mint, mint, FantailError::WrongMint);
        token::transfer(
            CpiContext::new(
                ctx.accounts.token_program.key(),
                Transfer {
                    from: ctx.accounts.sponsor_token.to_account_info(),
                    to: ctx.accounts.vault.to_account_info(),
                    authority: ctx.accounts.sponsor.to_account_info(),
                },
            ),
            amount,
        )?;
        s.funded = s.funded.checked_add(amount).ok_or(FantailError::Overflow)?;
        Ok(())
    }

    pub fn commit_squad(ctx: Context<CommitSquad>, squad_hash: [u8; 32]) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let season = &mut ctx.accounts.season;
        require!(now < season.lock_ts, FantailError::SeasonLocked);
        let sq = &mut ctx.accounts.squad;
        sq.season = season.key();
        sq.manager = ctx.accounts.manager.key();
        sq.squad_hash = squad_hash;
        sq.committed_at = now;
        sq.transfers_used = 0;
        sq.bump = ctx.bumps.squad;
        season.squads = season.squads.saturating_add(1);
        Ok(())
    }

    pub fn transfer_squad(ctx: Context<TransferSquad>, new_hash: [u8; 32]) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let season = &ctx.accounts.season;
        require!(now >= season.lock_ts + TRANSFER_DELAY && now < season.end_ts, FantailError::TransferWindowClosed);
        let sq = &mut ctx.accounts.squad;
        require!(sq.transfers_used == 0, FantailError::TransferUsed);
        sq.squad_hash = new_hash;
        sq.transfers_used = 1;
        Ok(())
    }

    pub fn finalize(ctx: Context<Finalize>, results_hash: [u8; 32]) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let s = &mut ctx.accounts.season;
        require!(now >= s.end_ts, FantailError::SeasonNotOver);
        require!(!s.finalized, FantailError::AlreadyFinalized);
        s.results_hash = results_hash;
        s.finalized = true;
        Ok(())
    }

    pub fn pay_prize(ctx: Context<PayPrize>, amount: u64) -> Result<()> {
        require!(amount > 0, FantailError::ZeroAmount);
        let s = &ctx.accounts.season;
        require!(s.finalized, FantailError::NotFinalized);
        let after = s.paid.checked_add(amount).ok_or(FantailError::Overflow)?;
        require!(after <= s.funded && amount <= ctx.accounts.vault.amount, FantailError::ExceedsVault);
        let id = s.season_id.to_le_bytes();
        let seeds: &[&[u8]] = &[SEASON_SEED, &id, &[s.bump]];
        token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.key(),
                Transfer {
                    from: ctx.accounts.vault.to_account_info(),
                    to: ctx.accounts.winner_token.to_account_info(),
                    authority: ctx.accounts.season.to_account_info(),
                },
                &[seeds],
            ),
            amount,
        )?;
        ctx.accounts.season.paid = after;
        Ok(())
    }
}

#[account]
#[derive(InitSpace)]
pub struct Season {
    pub season_id: u64,
    pub authority: Pubkey,
    pub sponsor: Pubkey,
    pub prize_mint: Pubkey,
    pub lock_ts: i64,
    pub end_ts: i64,
    pub results_hash: [u8; 32],
    pub finalized: bool,
    pub funded: u64,
    pub paid: u64,
    pub squads: u32,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct SquadCommit {
    pub season: Pubkey,
    pub manager: Pubkey,
    pub squad_hash: [u8; 32],
    pub committed_at: i64,
    pub transfers_used: u8,
    pub bump: u8,
}

#[derive(Accounts)]
#[instruction(season_id: u64)]
pub struct CreateSeason<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(init, payer = authority, space = 8 + Season::INIT_SPACE, seeds = [SEASON_SEED, &season_id.to_le_bytes()], bump)]
    pub season: Account<'info, Season>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct FundPrize<'info> {
    #[account(mut)]
    pub sponsor: Signer<'info>,
    #[account(mut, seeds = [SEASON_SEED, &season.season_id.to_le_bytes()], bump = season.bump)]
    pub season: Account<'info, Season>,
    pub prize_mint: Account<'info, Mint>,
    #[account(mut, token::mint = prize_mint, token::authority = sponsor)]
    pub sponsor_token: Account<'info, TokenAccount>,
    #[account(
        init_if_needed,
        payer = sponsor,
        seeds = [VAULT_SEED, season.key().as_ref()],
        bump,
        token::mint = prize_mint,
        token::authority = season,
    )]
    pub vault: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct CommitSquad<'info> {
    #[account(mut)]
    pub manager: Signer<'info>,
    #[account(mut, seeds = [SEASON_SEED, &season.season_id.to_le_bytes()], bump = season.bump)]
    pub season: Account<'info, Season>,
    #[account(init, payer = manager, space = 8 + SquadCommit::INIT_SPACE, seeds = [SQUAD_SEED, season.key().as_ref(), manager.key().as_ref()], bump)]
    pub squad: Account<'info, SquadCommit>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct TransferSquad<'info> {
    pub manager: Signer<'info>,
    #[account(seeds = [SEASON_SEED, &season.season_id.to_le_bytes()], bump = season.bump)]
    pub season: Account<'info, Season>,
    #[account(mut, seeds = [SQUAD_SEED, season.key().as_ref(), manager.key().as_ref()], bump = squad.bump, has_one = manager)]
    pub squad: Account<'info, SquadCommit>,
}

#[derive(Accounts)]
pub struct Finalize<'info> {
    pub authority: Signer<'info>,
    #[account(mut, seeds = [SEASON_SEED, &season.season_id.to_le_bytes()], bump = season.bump, has_one = authority)]
    pub season: Account<'info, Season>,
}

#[derive(Accounts)]
pub struct PayPrize<'info> {
    pub authority: Signer<'info>,
    #[account(mut, seeds = [SEASON_SEED, &season.season_id.to_le_bytes()], bump = season.bump, has_one = authority)]
    pub season: Account<'info, Season>,
    #[account(mut, seeds = [VAULT_SEED, season.key().as_ref()], bump, token::authority = season)]
    pub vault: Account<'info, TokenAccount>,
    #[account(mut, token::mint = vault.mint)]
    pub winner_token: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[error_code]
pub enum FantailError {
    #[msg("Lock time must be before end time")]
    BadTimes,
    #[msg("Amount must be positive")]
    ZeroAmount,
    #[msg("Season is already finalized")]
    AlreadyFinalized,
    #[msg("Prize mint does not match this season")]
    WrongMint,
    #[msg("Arithmetic overflow")]
    Overflow,
    #[msg("Season is locked: squads can no longer be committed")]
    SeasonLocked,
    #[msg("Transfers open 2 days after lock and close at season end")]
    TransferWindowClosed,
    #[msg("The one transfer for this season is already used")]
    TransferUsed,
    #[msg("Season has not ended yet")]
    SeasonNotOver,
    #[msg("Season is not finalized")]
    NotFinalized,
    #[msg("Payment exceeds the funded prize")]
    ExceedsVault,
}
