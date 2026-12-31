// 所有场景使用同一正交投影。相机位于 z=400，近远裁剪面为 1 和 800。
const vertexHeader = `
    uniform float height;
    vec4 project(vec3 p) {
        return vec4(p.x * (2.0 / 390.0) - 1.0, p.y * (2.0 / height) + 1.0,
                    -(2.0 * p.z + 1.0) / 799.0, 1.0);
    }
`;

// 每一组资源独立回收。龙的着色器编译失败时仍可正常使用物件实例。
export function createGlResources(gl) {
    const releases = [];

    function track(object, remove) {
        if (!object) throw new Error('WebGL 资源分配失败');
        releases.push(() => remove.call(gl, object));
        return object;
    }

    function compile(program, type, source) {
        const shader = gl.createShader(type);
        if (!shader) throw new Error('无法创建着色器');
        try {
            const header = type === gl.VERTEX_SHADER ? vertexHeader : '';
            gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + header + source);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
        } finally {
            // 挂接后标记删除，程序释放时由驱动回收。
            gl.deleteShader(shader);
        }
        return shader;
    }

    function program(vertex, fragment, names) {
        const id = track(gl.createProgram(), gl.deleteProgram);
        const vs = compile(id, gl.VERTEX_SHADER, vertex);
        const fs = compile(id, gl.FRAGMENT_SHADER, fragment);
        gl.linkProgram(id);
        if (!gl.getProgramParameter(id, gl.LINK_STATUS)) {
            const detail =
                gl.getShaderInfoLog(vs) || gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(id);
            throw new Error('着色器链接失败 ' + detail);
        }
        const locations = {};
        for (const name of ['height', ...names]) {
            const location = gl.getUniformLocation(id, name);
            if (location === null) throw new Error('着色器缺少参数 ' + name);
            locations[name] = location;
        }
        return { id, ...locations };
    }

    function array() {
        const vao = track(gl.createVertexArray(), gl.deleteVertexArray);
        gl.bindVertexArray(vao);
        return vao;
    }

    function buffer(data, usage = gl.STATIC_DRAW, target = gl.ARRAY_BUFFER) {
        const id = track(gl.createBuffer(), gl.deleteBuffer);
        gl.bindBuffer(target, id);
        gl.bufferData(target, data, usage);
        return id;
    }

    function attribute(slot, components, stride = 0, offset = 0, instance = false) {
        gl.enableVertexAttribArray(slot);
        gl.vertexAttribPointer(slot, components, gl.FLOAT, false, stride * 4, offset * 4);
        if (instance) gl.vertexAttribDivisor(slot, 1);
    }

    function texture() {
        return track(gl.createTexture(), gl.deleteTexture);
    }

    function check(stage) {
        const error = gl.getError();
        if (error !== gl.NO_ERROR) throw new Error(stage + ' WebGL 错误 ' + error);
    }

    function dispose() {
        for (const release of releases) release();
        releases.length = 0;
    }

    return { program, array, buffer, attribute, texture, check, dispose };
}
