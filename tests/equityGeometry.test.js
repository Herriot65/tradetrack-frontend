import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getPath} from 'recharts/lib/shape/Curve.js';
import {roundedEquityPaths,equityGradientStart} from '../src/components/charts/equityGeometry.js';

const numbers=path=>path.match(/[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi).map(Number);
const cubic=(a,b,c,d,t)=>(1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d;

test('matches the supplied midpoint construction and preserves every endpoint',()=>{
 const input=[{x:10,y:20},{x:30,y:5},{x:55,y:40}],copy=structuredClone(input);
 const paths=roundedEquityPaths(input,50);
 assert.equal(paths.line,'M10 20C20 20 20 5 30 5C42.5 5 42.5 40 55 40');
 assert.equal(paths.area,paths.line+'L55 50L10 50Z');assert.deepEqual(input,copy);
});

test('Recharts bumpX is the same connector used by individual-journal SVG charts',()=>{
 const input=[{x:1.25,y:30.25},{x:22.5,y:-19.75},{x:49.25,y:15.5},{x:66,y:15.5}];
 const ours=numbers(roundedEquityPaths(input,0).line),recharts=numbers(getPath({type:'bumpX',points:input}));
 assert.equal(ours.length,recharts.length);ours.forEach((n,i)=>assert.ok(Math.abs(n-recharts[i])<=.001));
});

test('rising, falling, flat and sign-crossing segments never overshoot or reverse',()=>{
 for(const [a,b]of [[0,40],[40,0],[-10,35],[35,-10],[0,0],[10,10],[-20,-5]]){
  let previous=a;
  for(let i=0;i<=1000;i++){
   const value=cubic(a,a,b,b,i/1000);
   assert.ok(value>=Math.min(a,b)-1e-10&&value<=Math.max(a,b)+1e-10);
   assert.ok((b>=a?value-previous:previous-value)>=-1e-10);previous=value;
  }
  assert.equal(cubic(a,a,b,b,0),a);assert.equal(cubic(a,a,b,b,1),b);
 }
});

test('missing observations split the fill, while real zero is preserved',()=>{
 const paths=roundedEquityPaths([{x:0,y:2},{x:1,y:0},null,{x:3,y:-1},{x:4,y:5}],10);
 assert.equal((paths.line.match(/M/g)||[]).length,2);assert.equal((paths.area.match(/Z/g)||[]).length,2);
 assert.match(paths.line,/C0.5 2 0.5 0 1 0M3 -1/);
 assert.deepEqual(roundedEquityPaths([],10),{line:'',area:''});
 assert.equal(roundedEquityPaths([null,{x:1,y:NaN}],0).line,'');
});

test('user-space gradient reproduces reference y=139 within the 57..389 frame',()=>{
 assert.equal(equityGradientStart(57,389),139);
 for(const baseline of [57,100,389])assert.ok(equityGradientStart(10,baseline)>=10&&equityGradientStart(10,baseline)<=baseline);
});
