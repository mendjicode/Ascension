import React from 'react'
const LABELS={owner:'Owner',moderator:'Moderator',subscriber:'Subscriber',player:'Player'}
export const accountRole=role=>Object.hasOwn(LABELS,role)?role:'player'
export function AccountName({name,role,showRole=true}){
 const value=accountRole(role)
 return <span className={'account-identity account-role-'+value}><span className="account-name">{name||'Player'}</span>{showRole&&<span className="account-role-badge">{LABELS[value]}</span>}</span>
}
