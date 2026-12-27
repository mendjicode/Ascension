#version 300 es
precision highp float;
in vec2 uv;
flat in vec4 bounds;
flat in vec4 params;
flat in vec2 size;
uniform sampler2D field;
uniform sampler2D masks;
uniform vec2 maskRow;
out vec4 outColor;
void main(){
    if(any(lessThan(uv,bounds.xy))||any(greaterThan(uv,bounds.zw)))discard;
    vec2 d=(abs(uv-.5)-.5)*size+params.x;
    float r=length(max(d,vec2(0.)))+min(max(d.x,d.y),0.)-params.x;
    if(r>0.)discard;
    // Independently shade and magnify a tile without redrawing its simulation.
    vec2 sampleUV=(uv-.5)*(1.-params.z*.045)+.5;
    sampleUV.x=mix(sampleUV.x,1.-sampleUV.x,params.w);
    vec3 rgb=texture(field,vec2(sampleUV.x,1.-sampleUV.y)).rgb;
    float edge=1.-smoothstep(-1.,0.,r);
    if(maskRow.x >= 0.) {
        float v = (maskRow.x + uv.y) / maskRow.y;
        float pad = .5 / float(textureSize(masks,0).y);
        v = clamp(v, maskRow.x / maskRow.y + pad, (maskRow.x+1.) / maskRow.y - pad);
        edge = texture(masks, vec2(uv.x, v)).a;
    }
    vec3 finalColor=rgb*params.y*(1.+.23*params.z);
    outColor=vec4(finalColor*edge,edge);
}
