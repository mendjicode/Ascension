// Offline poster & animation strip generator. Requires Mesa EGL, GLES3 and libwebp.
// All visual data is rendered directly from the same GLSL as the live preview.
#include <vector>
#include <string>
#include <fstream>
#include <iostream>
#include <cstring>
#include <cstdlib>
using namespace std;
using EGL=void*;
using U=unsigned;
extern "C" {
EGL eglGetDisplay(EGL);
U eglInitialize(EGL,int*,int*); U eglBindAPI(U); U eglChooseConfig(EGL,const int*,EGL*,int,int*);
EGL eglCreateContext(EGL,EGL,EGL,const int*); EGL eglCreatePbufferSurface(EGL,EGL,const int*);
U eglMakeCurrent(EGL,EGL,EGL,EGL);
U glCreateShader(U); void glShaderSource(U,int,const char**,int*);
void glCompileShader(U); void glGetShaderiv(U,U,int*); void glGetShaderInfoLog(U,int,int*,char*);
U glCreateProgram();void glAttachShader(U,U);void glLinkProgram(U);void glGetProgramiv(U,U,int*);
void glGetProgramInfoLog(U,int,int*,char*);void glUseProgram(U);int glGetUniformLocation(U,const char*);
void glUniform1f(int,float);void glUniform1i(int,int);void glUniform2f(int,float,float);
void glViewport(int,int,int,int);void glDrawArrays(U,int,int);
void glReadPixels(int,int,int,int,U,U,void*);
size_t WebPEncodeRGBA(const unsigned char*,int,int,int,float,unsigned char**);
void WebPFree(void*);
}
U compile(const char* path,U kind){
    ifstream input(path);
    string src((istreambuf_iterator<char>(input)),istreambuf_iterator<char>());
    U shader=glCreateShader(kind);const char* ptr=src.c_str();
    glShaderSource(shader,1,&ptr,nullptr);glCompileShader(shader);
    int ok=0; glGetShaderiv(shader,0x8B81,&ok);
    if(!ok){char log[16384]={};glGetShaderInfoLog(shader,sizeof(log),nullptr,log);cerr<<log;exit(2);}return shader;
}
int main(int argc,char** argv){
    if(argc!=9){cerr<<"tier width height frames columns aspect quality output.webp\n";return 1;}
    setenv("EGL_PLATFORM","surfaceless",0);
    int tier=atoi(argv[1]),w=atoi(argv[2]),h=atoi(argv[3]),n=atoi(argv[4]),cols=atoi(argv[5]);
    bool pipe=string(argv[8])=="-";
    int rows=pipe?1:(n+cols-1)/cols, W=w*cols,H=h*rows, count;
    auto d=eglGetDisplay(nullptr);EGL c;
    const int config[]={0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3038};
    const int surface[]={0x3057,w,0x3056,h,0x3038};
    const int context[]={0x3098,3,0x3038};
    if(!eglInitialize(d,nullptr,nullptr)||!eglBindAPI(0x30a0)||!eglChooseConfig(d,config,&c,1,&count)||count<1)return 3;
    auto sf=eglCreatePbufferSurface(d,c,surface);
    auto ctx=eglCreateContext(d,c,nullptr,context);
    if(!eglMakeCurrent(d,sf,sf,ctx))return 4;
    auto pr=glCreateProgram();glAttachShader(pr,compile("src/effects/field.vert",0x8b31));glAttachShader(pr,compile("src/effects/field.frag",0x8b30));
    glLinkProgram(pr);int ok=0;glGetProgramiv(pr,0x8B82,&ok);
    if(!ok){char log[16384]={};glGetProgramInfoLog(pr,sizeof(log),nullptr,log);cerr<<log;return 5;}
    glUseProgram(pr);glViewport(0,0,w,h);
    glUniform1i(glGetUniformLocation(pr,"tier"),tier);glUniform1f(glGetUniformLocation(pr,"detail"),1.);
    glUniform1f(glGetUniformLocation(pr,"rise"),-1.);glUniform1f(glGetUniformLocation(pr,"aspect"),atof(argv[6]));
    vector<unsigned char> img(W*H*4,255),buf(w*h*4);
    for(int k=0;k<n;k++){
        glUniform1f(glGetUniformLocation(pr,"time"),.6+k*6.28318530718/n);
        glDrawArrays(4,0,3);glReadPixels(0,0,w,h,0x1908,0x1401,buf.data());
        if(pipe){cout.write((char*)buf.data(),buf.size());continue;}
        for(int y=0;y<h;y++)memcpy(&img[4*((k/cols*h+y)*W+k%cols*w)],&buf[(h-1-y)*w*4],w*4);
    }
    if(pipe)return 0;
    unsigned char* bytes=nullptr;size_t len=WebPEncodeRGBA(img.data(),W,H,W*4,atof(argv[7]),&bytes);
    if(!len)return 6;
    ofstream output(argv[8],ios::binary); output.write((char*)bytes,len);
    WebPFree(bytes);
}
