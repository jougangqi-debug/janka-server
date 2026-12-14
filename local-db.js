const {PGlite}=require('@electric-sql/pglite')
const db=new PGlite(__dirname+'/data')
let tail=Promise.resolve()
async function connect(){
  const wait=tail
  let release
  tail=new Promise(r=>release=r)
  await wait
  return {release,async query(sql,args){
    const r=await db.query(sql,args)
    return {...r,rowCount:r.affectedRows}
  }}
}
module.exports={connect,async query(sql,args){
  const client=await connect()
  try{return await client.query(sql,args)}finally{client.release()}
}}
