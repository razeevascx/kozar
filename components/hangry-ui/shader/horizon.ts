/*
Horizon from https://pixilui.com/backgrounds/horizon
Original shader by Anant Jain, adapted from GLSL to WGSL.

MIT License

Copyright (c) 2026 Designpixil

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

// Adapted from https://ui.razeev.com/r/horizon-background.json for native WebGPU.
export const horizon = `
struct Config {
  size: vec2f,
  time: f32,
}

@group(0) @binding(0) var<uniform> cfg: Config;

@vertex fn vertex(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let corners = array(vec2f(-1, -1), vec2f(3, -1), vec2f(-1, 3));
  return vec4f(corners[i], 0, 1);
}

fn hash(point: vec2f) -> f32 {
  let p = fract(point.xyx * 0.1031);
  let q = p + dot(p, p.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

fn bayer2(point: vec2f) -> f32 {
  let cell = floor(point);
  return fract(dot(cell, vec2f(0.5, cell.y * 0.75)));
}

fn bayer8(cell: vec2f) -> f32 {
  return bayer2(cell * 0.25) * 0.0625 + bayer2(cell * 0.5) * 0.25 + bayer2(cell);
}

fn ramp(t: f32) -> vec3f {
  let stops = array<vec3f, 5>(
    vec3f(0.155, 0.005, -0.055),
    vec3f(0.32, -0.005, -0.135),
    vec3f(0.53, -0.02, -0.225),
    vec3f(0.80, -0.025, -0.11),
    vec3f(0.98, 0.0, -0.015)
  );
  let position = clamp(t, 0.0, 1.0) * 4.0;
  let index = u32(min(floor(position), 3.0));
  let lab = mix(stops[index], stops[index + 1u], position - f32(index));
  let lms = vec3f(
    dot(lab, vec3f(1.0, 0.3963377774, 0.2158037573)),
    dot(lab, vec3f(1.0, -0.1055613458, -0.0638541728)),
    dot(lab, vec3f(1.0, -0.0894841775, -1.291485548))
  );
  let linear = lms * lms * lms;
  let rgb = clamp(vec3f(
    dot(linear, vec3f(4.0767416621, -3.3077115913, 0.2309699292)),
    dot(linear, vec3f(-1.2684380046, 2.6097574011, -0.3413193965)),
    dot(linear, vec3f(-0.0041960863, -0.7034186147, 1.707614701))
  ), vec3f(0.0), vec3f(1.0));
  return select(rgb * 12.92, 1.055 * pow(rgb, vec3f(1.0 / 2.4)) - 0.055, rgb >= vec3f(0.0031308));
}

@fragment fn fs_main(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let point = pixel.xy;
  let uv = point / cfg.size;
  let height = cfg.size.y;
  let centerX = point.x - cfg.size.x * 0.7;
  let spread = centerX / (max(cfg.size.x * 0.5, 520.0) * 1.05);
  let glow = exp(-spread * spread * 1.6) * exp(-(height - point.y) / (height * 0.26))
    * (0.93 + 0.07 * sin(cfg.time * 0.25));
  let tone = 0.22 * smoothstep(0.0, 1.0, uv.y) + glow * 0.78;
  let drift = sin(uv.x * 12.0 + uv.y * 21.0 - cfg.time * 1.8)
    + 0.5 * sin(uv.x * -15.0 + uv.y * 9.0 - cfg.time * 2.4);
  let motion = 0.055 * drift * smoothstep(0.02, 0.24, tone);
  let threshold = bayer8(floor(point / 3.0));
  let dithered = clamp(floor((tone + motion) * 14.0 + threshold) / 14.0, 0.0, 1.0);
  let grain = (hash(vec2f(pixel.x, height - pixel.y) + 17.31) - 0.5) * 0.035;
  let color = ramp(dithered) + grain;
  return vec4f(clamp(color, vec3f(0.0), vec3f(1.0)), 1.0);
}
`;
