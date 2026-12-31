#include <EGL/egl.h>
#include <GLES3/gl3.h>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <sstream>
#include <string>
#include <vector>

static std::string readFile(const char* p) {
    std::ifstream f(p);
    std::stringstream ss;
    ss << f.rdbuf();
    return ss.str();
}

int main(int argc, char** argv) {
    if (argc < 3) { fprintf(stderr, "usage: %s <frag> <out.ppm> [w] [h]\n", argv[0]); return 2; }
    int W = argc > 3 ? atoi(argv[3]) : 960;
    int H = argc > 4 ? atoi(argv[4]) : 540;

    EGLDisplay dpy = eglGetDisplay(EGL_DEFAULT_DISPLAY);
    if (dpy == EGL_NO_DISPLAY || !eglInitialize(dpy, nullptr, nullptr)) {
        fprintf(stderr, "eglInitialize failed\n"); return 1;
    }
    const EGLint cfgAttr[] = {
        EGL_SURFACE_TYPE, EGL_PBUFFER_BIT,
        EGL_RENDERABLE_TYPE, EGL_OPENGL_ES3_BIT,
        EGL_RED_SIZE, 8, EGL_GREEN_SIZE, 8, EGL_BLUE_SIZE, 8, EGL_ALPHA_SIZE, 8,
        EGL_NONE
    };
    EGLConfig cfg; EGLint n = 0;
    eglChooseConfig(dpy, cfgAttr, &cfg, 1, &n);
    const EGLint pbAttr[] = { EGL_WIDTH, W, EGL_HEIGHT, H, EGL_NONE };
    EGLSurface surf = eglCreatePbufferSurface(dpy, cfg, pbAttr);
    const EGLint ctxAttr[] = { EGL_CONTEXT_CLIENT_VERSION, 3, EGL_NONE };
    EGLContext ctx = eglCreateContext(dpy, cfg, EGL_NO_CONTEXT, ctxAttr);
    if (!eglMakeCurrent(dpy, surf, surf, ctx)) { fprintf(stderr, "eglMakeCurrent failed\n"); return 1; }

    const char* vsSrc = "#version 300 es\n"
        "const vec2 P[3] = vec2[3](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));\n"
        "void main(){ gl_Position = vec4(P[gl_VertexID], 0.0, 1.0); }\n";
    std::string fsSrc = "#version 300 es\nprecision highp float;\n"
        "uniform vec3 iResolution;\nuniform float iTime;\nuniform vec4 iMouse;\n"
        "out vec4 _outColor;\n"
        + readFile(argv[1]) +
        "\nvoid main(){ mainImage(_outColor, gl_FragCoord.xy); }\n";

    auto compile = [](GLenum type, const char* src) {
        GLuint s = glCreateShader(type);
        glShaderSource(s, 1, &src, nullptr);
        glCompileShader(s);
        GLint ok = 0; glGetShaderiv(s, GL_COMPILE_STATUS, &ok);
        if (!ok) { char log[2048]; glGetShaderInfoLog(s, sizeof(log), nullptr, log); fprintf(stderr, "Shader error:\n%s\n", log); exit(1); }
        return s;
    };
    GLuint prog = glCreateProgram();
    glAttachShader(prog, compile(GL_VERTEX_SHADER, vsSrc));
    glAttachShader(prog, compile(GL_FRAGMENT_SHADER, fsSrc.c_str()));
    glLinkProgram(prog);
    glUseProgram(prog);
    glUniform3f(glGetUniformLocation(prog, "iResolution"), (float)W, (float)H, 1.0f);
    glUniform1f(glGetUniformLocation(prog, "iTime"), 4.2f);
    glUniform4f(glGetUniformLocation(prog, "iMouse"), 0.0f, 0.0f, 0.0f, 0.0f);

    glViewport(0, 0, W, H);
    glDrawArrays(GL_TRIANGLES, 0, 3);
    glFinish();

    std::vector<unsigned char> rgba(W * H * 4);
    glReadPixels(0, 0, W, H, GL_RGBA, GL_UNSIGNED_BYTE, rgba.data());

    FILE* fp = fopen(argv[2], "wb");
    fprintf(fp, "P6\n%d %d\n255\n", W, H);
    for (int y = H - 1; y >= 0; --y) {
        for (int x = 0; x < W; ++x) {
            const unsigned char* px = &rgba[(y * W + x) * 4];
            fwrite(px, 1, 3, fp);
        }
    }
    fclose(fp);
    return 0;
}
