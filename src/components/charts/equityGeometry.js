// The supplied reference uses C(midX, y0, midX, y1, x1, y1).
// Each connector passes through both observations with horizontal end tangents.
// Its x and y derivatives do not reverse sign, so it cannot overshoot either endpoint.
export function equityInterpolation(pointCount) {
  return pointCount>60?'linear':'bumpX';
}

export function equityTickIndices(pointCount, limit) {
  const count=Math.min(Math.max(0,pointCount),Math.max(1,limit));
  if(!count)return [];
  if(count===1)return [0];
  return [...new Set(Array.from({length:count},(_,i)=>Math.round(i*(pointCount-1)/(count-1))))];
}

export function equityPaths(points, baseline, interpolation=equityInterpolation(points.filter(point=>point&&Number.isFinite(point.x)&&Number.isFinite(point.y)).length)) {
  const segments=[];
  let segment=[];
  for(const point of points){
    if(point && Number.isFinite(point.x) && Number.isFinite(point.y))segment.push(point);
    else if(segment.length){segments.push(segment);segment=[];}
  }
  if(segment.length)segments.push(segment);
  const paths=segments.map(segment=>{
    const first=segment[0],last=segment.at(-1);
    const line=segment.slice(1).reduce((path,point,index)=>{
      const previous=segment[index],mid=(previous.x+point.x)/2;
      return interpolation==='linear'?`${path}L${point.x} ${point.y}`:`${path}C${mid} ${previous.y} ${mid} ${point.y} ${point.x} ${point.y}`;
    },`M${first.x} ${first.y}`);
    return {line,area:`${line}L${last.x} ${baseline}L${first.x} ${baseline}Z`};
  });
  return {line:paths.map(path=>path.line).join(''),area:paths.map(path=>path.area).join('')};
}

// User-space paint starts at the same relative height as y=139 in the 57..389 reference plot.
export function equityGradientStart(top, baseline) {
  return top+(baseline-top)*82/332;
}

export function roundedEquityPaths(points, baseline) {
  return equityPaths(points,baseline,'bumpX');
}
