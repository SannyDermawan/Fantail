// Exports the Fantail program IDL. The app and backend encode the few instructions they need by hand
// (see app/src/lib/program.ts and backend/src/chain.ts); discriminators match target/idl/fantail.json.
import FantailIDL from '../target/idl/fantail.json'

export { FantailIDL }
