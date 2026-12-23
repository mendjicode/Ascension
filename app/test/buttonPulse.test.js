import test from 'node:test'
import assert from 'node:assert/strict'
import {installButtonPulse} from '../src/buttonPulse.js'

test('button pulse repeats, ignores disabled/reduced motion and cleans up', () => {
  let listener
  let change
  const created=[]
  const mq={matches:false,addEventListener(_,fn){change=fn},removeEventListener(){change=null}}
  class MockElement {
    disabled=false
    brand=false
    closest(){return this}
    matches(selector){return this.disabled || (this.brand && selector.includes('.brand'))}
    animate(frames, opts){
      let reject
      const animation={frames,opts,cancelled:false,finished:new Promise((_,r)=>{reject=r}),cancel(){this.cancelled=true;reject(new Error('cancelled'))}}
      created.push(animation)
      return animation
    }
  }
  globalThis.window={matchMedia:()=>mq}
  globalThis.document={addEventListener(_,fn){listener=fn},removeEventListener(){listener=null}}
  globalThis.Element=MockElement
  globalThis.getComputedStyle=()=>({boxShadow:'none',getPropertyValue:()=> '#ff728c'})
  const stop=installButtonPulse()
  const button=new MockElement()
  const event={target:button,defaultPrevented:false}
  try {
    listener(event)
    assert.equal(created.length,1)
    assert.equal(created[0].opts.duration,680)
    assert.equal(created[0].frames.length,5)
    listener(event)
    assert.equal(created.length,2)
    assert.equal(created[0].cancelled,true)
    button.disabled=true
    listener(event)
    assert.equal(created.length,2)
    button.disabled=false
    button.brand=true
    listener(event)
    assert.equal(created.length,2, 'brand never emits a click pulse')
    button.brand=false
    mq.matches=true
    change()
    assert.equal(created[1].cancelled,true)
    listener(event)
    assert.equal(created.length,2)
  } finally {
    stop()
    assert.equal(listener,null)
    assert.equal(change,null)
    assert.equal(installButtonPulse(true),undefined)
    delete globalThis.window
    delete globalThis.document
    delete globalThis.Element
    delete globalThis.getComputedStyle
  }
})
