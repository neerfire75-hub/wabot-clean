const { makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys')
const express = require('express')
const path = require('path')
const fs = require('fs')
const app = express()
app.use(express.json())
app.use(express.static(__dirname))
let users = 0
let paired = []
try{ users = parseInt(fs.readFileSync('users.txt','utf8'))||0 }catch(e){}
try{ paired = JSON.parse(fs.readFileSync('paired.json','utf8')) }catch(e){ paired=[] }
let pendingPhone = null
async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_pair')
  const sock = makeWASocket({ auth: state, printQRInTerminal: false, browser: ["Ubuntu","Chrome","22.04"] })
  sock.ev.on('creds.update', saveCreds)
  sock.ev.on('connection.update', u => {
    console.log('conn:', u.connection)
    if(u.connection === 'open' && pendingPhone && !paired.includes(pendingPhone)){
      paired.push(pendingPhone)
      users = paired.length
      fs.writeFileSync('paired.json', JSON.stringify(paired))
      fs.writeFileSync('users.txt', String(users))
      console.log('✅ واحد نصب فعلا:', pendingPhone, 'العدد:', users)
      pendingPhone = null
    }
  })
  app.get('/', (req,res) => res.sendFile(path.join(__dirname, 'miky_new.html')))
  app.get('/stats', (req,res) => res.json({ users }))
  app.post('/pair', async (req,res) => {
    try {
      let phone = (req.body.phone||'').replace(/\D/g,'')
      if(phone.startsWith('0')) phone = '20' + phone.slice(1)
      pendingPhone = phone
      const code = await sock.requestPairingCode(phone)
      res.json({ code, users })
    } catch(e){ console.log('pair err', e.message); res.status(500).json({ msg: 'استنى 10 ثواني وجرب تاني: ' + e.message }) }
  })
  app.listen(3000, () => console.log('shaghal on 3000'))
}
start()
