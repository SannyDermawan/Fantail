
export const FantailErrorCode = {
  BadTimes: 6000,
  ZeroAmount: 6001,
  AlreadyFinalized: 6002,
  WrongMint: 6003,
  Overflow: 6004,
  SeasonLocked: 6005,
  TransferWindowClosed: 6006,
  TransferUsed: 6007,
  SeasonNotOver: 6008,
  NotFinalized: 6009,
  ExceedsVault: 6010
};

export type FantailErrorName = keyof typeof FantailErrorCode;
