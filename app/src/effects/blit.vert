#version 300 es
precision highp float;
// One quad per visible surface. Instance data is in CSS pixels.
layout(location=0) in vec4 box;
layout(location=1) in vec4 cut;
layout(location=2) in vec4 style;
uniform vec2 viewport;
out vec2 uv;
flat out vec4 bounds;
flat out vec4 params;
flat out vec2 size;
void main(){
    vec2 quad=vec2(gl_VertexID%2, gl_VertexID/2);
    vec2 point=box.xy+quad*box.zw;
    gl_Position=vec4((point/viewport*2.-1.)*vec2(1.,-1.),0.,1.);
    uv=quad;
    bounds=cut;
    params=style;
    size=box.zw;
}
