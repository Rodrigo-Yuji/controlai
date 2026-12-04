import test from 'node:test';
import assert from 'node:assert/strict';
import {allowsNativeMenu,blockContextMenu} from './no-context-menu.ts';
const node=(editable:boolean)=>({closest:(selector:string)=>editable&&selector.includes('input')?{}:null});
test('context menu stays only inside editable fields',()=>{
 assert.equal(allowsNativeMenu(node(true)),true);
 assert.equal(allowsNativeMenu(node(false)),false);
 assert.equal(allowsNativeMenu(null),false);
 let handler:((e:{target:unknown;preventDefault:()=>void})=>void)|undefined;
 blockContextMenu({addEventListener:((_:string,h:typeof handler)=>{handler=h;}) as never});
 let prevented=0;const preventDefault=()=>{prevented++;};
 handler!({target:node(false),preventDefault});handler!({target:node(true),preventDefault});
 assert.equal(prevented,1);
});
