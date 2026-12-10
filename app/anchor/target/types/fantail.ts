/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/fantail.json`.
 */
export type Fantail = {
  "address": "DaUTpxayNe54yjr67qFovZLThjtdPSx2ArXc1D1hA2j6",
  "metadata": {
    "name": "fantail",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Fantail: weekly fantasy league seasons, squad commitments and sponsor prize escrow"
  },
  "instructions": [
    {
      "name": "commitSquad",
      "discriminator": [
        172,
        175,
        182,
        215,
        206,
        90,
        205,
        62
      ],
      "accounts": [
        {
          "name": "manager",
          "writable": true,
          "signer": true
        },
        {
          "name": "season",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  101,
                  97,
                  115,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "season.seasonId",
                "account": "season"
              }
            ]
          }
        },
        {
          "name": "squad",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  113,
                  117,
                  97,
                  100
                ]
              },
              {
                "kind": "account",
                "path": "season"
              },
              {
                "kind": "account",
                "path": "manager"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "squadHash",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        }
      ]
    },
    {
      "name": "createSeason",
      "discriminator": [
        38,
        108,
        29,
        127,
        60,
        126,
        101,
        3
      ],
      "accounts": [
        {
          "name": "authority",
          "writable": true,
          "signer": true
        },
        {
          "name": "season",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  101,
                  97,
                  115,
                  111,
                  110
                ]
              },
              {
                "kind": "arg",
                "path": "seasonId"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "seasonId",
          "type": "u64"
        },
        {
          "name": "lockTs",
          "type": "i64"
        },
        {
          "name": "endTs",
          "type": "i64"
        }
      ]
    },
    {
      "name": "finalize",
      "discriminator": [
        171,
        61,
        218,
        56,
        127,
        115,
        12,
        217
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true,
          "relations": [
            "season"
          ]
        },
        {
          "name": "season",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  101,
                  97,
                  115,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "season.seasonId",
                "account": "season"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "resultsHash",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        }
      ]
    },
    {
      "name": "fundPrize",
      "discriminator": [
        243,
        117,
        119,
        184,
        213,
        156,
        93,
        153
      ],
      "accounts": [
        {
          "name": "sponsor",
          "writable": true,
          "signer": true
        },
        {
          "name": "season",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  101,
                  97,
                  115,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "season.seasonId",
                "account": "season"
              }
            ]
          }
        },
        {
          "name": "prizeMint"
        },
        {
          "name": "sponsorToken",
          "writable": true
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "season"
              }
            ]
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "payPrize",
      "discriminator": [
        80,
        130,
        106,
        28,
        177,
        138,
        226,
        26
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true,
          "relations": [
            "season"
          ]
        },
        {
          "name": "season",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  101,
                  97,
                  115,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "season.seasonId",
                "account": "season"
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "season"
              }
            ]
          }
        },
        {
          "name": "winnerToken",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "transferSquad",
      "discriminator": [
        161,
        11,
        136,
        70,
        201,
        155,
        229,
        80
      ],
      "accounts": [
        {
          "name": "manager",
          "signer": true,
          "relations": [
            "squad"
          ]
        },
        {
          "name": "season",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  101,
                  97,
                  115,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "season.seasonId",
                "account": "season"
              }
            ]
          }
        },
        {
          "name": "squad",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  113,
                  117,
                  97,
                  100
                ]
              },
              {
                "kind": "account",
                "path": "season"
              },
              {
                "kind": "account",
                "path": "manager"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "newHash",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "season",
      "discriminator": [
        76,
        67,
        93,
        156,
        180,
        157,
        248,
        47
      ]
    },
    {
      "name": "squadCommit",
      "discriminator": [
        71,
        45,
        166,
        37,
        133,
        172,
        201,
        154
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "badTimes",
      "msg": "Lock time must be before end time"
    },
    {
      "code": 6001,
      "name": "zeroAmount",
      "msg": "Amount must be positive"
    },
    {
      "code": 6002,
      "name": "alreadyFinalized",
      "msg": "Season is already finalized"
    },
    {
      "code": 6003,
      "name": "wrongMint",
      "msg": "Prize mint does not match this season"
    },
    {
      "code": 6004,
      "name": "overflow",
      "msg": "Arithmetic overflow"
    },
    {
      "code": 6005,
      "name": "seasonLocked",
      "msg": "Season is locked: squads can no longer be committed"
    },
    {
      "code": 6006,
      "name": "transferWindowClosed",
      "msg": "Transfers open 2 days after lock and close at season end"
    },
    {
      "code": 6007,
      "name": "transferUsed",
      "msg": "The one transfer for this season is already used"
    },
    {
      "code": 6008,
      "name": "seasonNotOver",
      "msg": "Season has not ended yet"
    },
    {
      "code": 6009,
      "name": "notFinalized",
      "msg": "Season is not finalized"
    },
    {
      "code": 6010,
      "name": "exceedsVault",
      "msg": "Payment exceeds the funded prize"
    }
  ],
  "types": [
    {
      "name": "season",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "seasonId",
            "type": "u64"
          },
          {
            "name": "authority",
            "type": "pubkey"
          },
          {
            "name": "sponsor",
            "type": "pubkey"
          },
          {
            "name": "prizeMint",
            "type": "pubkey"
          },
          {
            "name": "lockTs",
            "type": "i64"
          },
          {
            "name": "endTs",
            "type": "i64"
          },
          {
            "name": "resultsHash",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "finalized",
            "type": "bool"
          },
          {
            "name": "funded",
            "type": "u64"
          },
          {
            "name": "paid",
            "type": "u64"
          },
          {
            "name": "squads",
            "type": "u32"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "squadCommit",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "season",
            "type": "pubkey"
          },
          {
            "name": "manager",
            "type": "pubkey"
          },
          {
            "name": "squadHash",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "committedAt",
            "type": "i64"
          },
          {
            "name": "transfersUsed",
            "type": "u8"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    }
  ]
};
