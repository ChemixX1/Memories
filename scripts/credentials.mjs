// Read the three values through a private pipe. Only salted verifiers are written.
import { writeFile, mkdir } from 'node:fs/promises'
import { keyOf, verifier } from '../server/access.mjs'
let input=''
for await(const chunk of process.stdin) input+=chunk
const [name,password,pin]=input.trimEnd().split(/\r?\n/)
if(!name?.trim() || !password?.trim() || !/^\d{6}$/.test(pin)) throw new Error('Datos no válidos')
const seed={id:1,login_hash:await verifier(keyOf(name,password)),pin_hash:await verifier(pin)}
await mkdir('.private',{recursive:true})
await writeFile('.private/seed.json',JSON.stringify(seed),{flag:'wx',mode:0o600})
