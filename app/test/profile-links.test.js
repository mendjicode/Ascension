import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'

test('Public profile and preview use real scores and clickable publication links; workshop respects profile privacy',async()=>{
 const server=await createServer({configFile:false,root:new URL('../',import.meta.url).pathname,server:{middlewareMode:true,watch:null},appType:'custom'})
 try{
  const {ProfileCard}=await server.ssrLoadModule('/src/ProfileViews.jsx')
  const {AuthorLink}=await server.ssrLoadModule('/src/CommunityViews.jsx')
  const info={profile:{nickname:'Tester'},scores:{'Neon|Corrode':4,'Omen|Bind':3},lineups:[{publicId:'published-id',localId:'local-id',title:'Test lineup'}],collections:[{id:'collection',title:'Collection',items:['local-id']}]}
  for(const ownerId of [undefined,'author-id']){
   const html=renderToStaticMarkup(React.createElement(ProfileCard,{info,ownerId}))
   assert.match(html,/aria-label="Neon, Corrode: Опытный"[^>]+data-level="4">4<\/span>/)
   assert.match(html,/aria-label="Omen, Bind: Практик"[^>]+data-level="3">3<\/span>/)
   assert.equal((html.match(/href="#workshop\/published-id"/g)||[]).length,2)
  }
  const publicPool={...info,mains:['Omen','KAY/O','Cypher','Neon'],stats:{bench:['Clove','Sova','Killjoy','Jett','Omen','Unknown']}}
  const poolHtml=renderToStaticMarkup(React.createElement(ProfileCard,{info:publicPool}))
  assert.match(poolHtml,/Bench · Запасные агенты/)
  for(const name of ['Clove','Sova','Killjoy','Jett'])assert.match(poolHtml,new RegExp(name+'</span>'))
  assert.doesNotMatch(poolHtml,/Unknown<\/span>/)
  const author={author:'Tester',authorId:'author-id',profilePublic:true}
  assert.match(renderToStaticMarkup(React.createElement(AuthorLink,{l:author})),/href="#player\/author-id"/)
  assert.match(renderToStaticMarkup(React.createElement(AuthorLink,{l:{...author,authorRole:'owner'}})),/account-role-owner/)
  assert.match(renderToStaticMarkup(React.createElement(AuthorLink,{l:author})),/Player/)
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(AuthorLink,{l:{...author,profilePublic:false}})),/href=/)
 }finally{await server.close()}
})

