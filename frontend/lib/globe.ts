import type { City } from "./api";

const rad = Math.PI / 180;

export type View = { longitude: number; latitude: number; zoom: number };
// Wrap longitudes before interpolation to avoid a full spin at the date line.
export function travel(
  from: View,
  to: View,
  progress: number,
  fly = false,
): View {
  if (progress >= 1) return to;
  if (progress <= 0) return from;
  const longitude =
    ((((to.longitude - from.longitude) % 360) + 540) % 360) - 180;
  const latitude = to.latitude - from.latitude;
  const t = fly
    ? progress * progress * (3 - 2 * progress)
    : 1 - (1 - progress) ** 3;
  const arc = fly
    ? Math.min(0.48, Math.hypot(longitude, latitude) / 250) * 4 * t * (1 - t)
    : 0;
  return {
    longitude: from.longitude + longitude * t,
    latitude: from.latitude + latitude * t,
    zoom: Math.max(0.42, from.zoom + (to.zoom - from.zoom) * t - arc),
  };
}
export function frame(view: View, width: number, height: number) {
  // Pull the eye away at low zoom to reveal more of the hemisphere.
  const distance = 1.52 + 5 * Math.max(0, 1 - view.zoom);
  const focal = Math.sqrt(distance ** 2 - 1);
  const mobile = width < 820;
  const radius =
    Math.min(height * (mobile ? 0.81 : 0.94), width * 0.81) * view.zoom;
  const x = width * (mobile ? 0.49 : 0.6);
  const focusY = height * (mobile ? 0.43 : 0.46);
  // Aim above the sphere's center so the northern horizon stays in frame.
  const delta =
    Math.min(0.58, Math.max(0, (radius - focusY + height * 0.06) / radius)) /
    Math.max(1, view.zoom);
  const tilt = Math.asin(
    (delta * focal) / (distance + Math.sqrt(1 - delta ** 2)),
  );
  const lat = Math.max(-Math.PI / 2, view.latitude * rad - tilt);
  const angle = view.latitude * rad - lat;
  const y =
    focusY + (radius * focal * Math.sin(angle)) / (distance - Math.cos(angle));
  return {
    x,
    y,
    radius,
    lat,
    distance,
    focal,
    lon: view.longitude * rad,
    width,
    height,
  };
}

export function project(
  city: Pick<City, "latitude" | "longitude">,
  camera: ReturnType<typeof frame>,
) {
  const a = city.latitude * rad,
    b = city.longitude * rad - camera.lon;
  const z =
    Math.sin(a) * Math.sin(camera.lat) +
    Math.cos(a) * Math.cos(b) * Math.cos(camera.lat);
  if (z < 1 / camera.distance) return null;
  const scale = (camera.radius * camera.focal) / (camera.distance - z);
  const x = camera.x + scale * Math.cos(a) * Math.sin(b);
  const y =
    camera.y -
    scale *
      (Math.sin(a) * Math.cos(camera.lat) -
        Math.cos(a) * Math.cos(b) * Math.sin(camera.lat));
  return { x, y };
}

// Intersect each camera ray with the unit sphere. The inverse transform above
// anchors accessible DOM controls to the same geographic coordinates.
const vertex = `#version 300 es
void main(){
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;
const fragment = `#version 300 es
precision highp float;
uniform vec3 sphere;
uniform vec2 center;
uniform sampler2D earth;
uniform float distanceToEye;
out vec4 pixel;
void main(){
  vec2 p = (gl_FragCoord.xy-sphere.xy)/sphere.z;
  float edge = 1. - length(p);
  vec3 blue=vec3(.012,.59,1.);
  if(edge < 0.){
    float star=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
    vec3 sky=vec3(.003,.012,.025)+vec3(.32)*smoothstep(.9988,1.,star);
    pixel=vec4(sky+blue*(.35*exp(edge*52.)+.09*exp(edge*10.)),1.);
    return;
  }
  float d=distanceToEye;
  float k=sqrt(d*d-1.);
  float t=k/(d+sqrt(max(0.,1.-dot(p,p))));
  vec3 n=vec3(p*t,d-k*t);
  float c=cos(center.y), s=sin(center.y);
  float lat=asin(clamp(n.y*c+n.z*s,-1.,1.));
  float lon=center.x+atan(n.x,n.z*c-n.y*s);
  vec2 uv=vec2(.5+lon/6.2831853,.5-lat/3.14159265);
  vec3 sampleColor=texture(earth,uv).rgb;
  float lights=smoothstep(.14,.59,sampleColor.r);
  vec3 ground=sampleColor*vec3(.9,1.10,.79)+vec3(.0,.018,.033);
  ground+=smoothstep(.06,.15,sampleColor.r)*vec3(.04,.009,0.);
  vec3 amber=vec3(1.0,.51,.12)*min(1.2,sampleColor.r*1.9)+vec3(0.,.37,.53)*pow(sampleColor.r,3.);
  vec3 color=mix(ground,amber,lights);
  color+=blue*(.30*exp(-edge*13.)+.68*exp(-edge*110.));
  color+=vec3(.48,.9,1.)*exp(-edge*300.);
  pixel=vec4(color,1.);
}`;

export function createGlobe(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
  });
  if (!gl) throw new Error("WebGL unavailable");
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    throw new Error("Globe shader unavailable");
  }
  gl.useProgram(program);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  const eye = gl.getUniformLocation(program, "distanceToEye");
  const sphere = gl.getUniformLocation(program, "sphere");
  const center = gl.getUniformLocation(program, "center");
  return {
    small:
      gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192 || window.innerWidth < 820,
    load(image: HTMLImageElement) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image,
      );
      gl.generateMipmap(gl.TEXTURE_2D);
      if (gl.getError() !== gl.NO_ERROR)
        throw new Error("Globe texture unavailable");
    },
    draw(camera: ReturnType<typeof frame>) {
      const { width, height, x, y, lat, lon, radius } = camera;
      const scale = Math.min(window.devicePixelRatio, 1.75, 3200 / width);
      const w = Math.round(width * scale),
        h = Math.round(height * scale);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform3f(sphere, x * scale, (height - y) * scale, radius * scale);
      gl.uniform1f(eye, camera.distance);
      gl.uniform2f(center, lon, lat);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    },
  };
}
