// نگاه تصویر: رنگ‌پردازی سینمایی درون خود سایه‌زن‌ها (بی‌پس‌پردازش و بی‌هزینه‌ی گذر اضافه)؛ گوشی و کامپیوتر یک تصویر می‌گیرند
import * as THREE from 'three';
export const PHONE = matchMedia('(pointer:coarse)').matches;
// سافاری آیفون تعداد هسته را عمداً کم می‌گوید و حافظه را نمی‌گوید: آیفون و آیپد «ضعیف» شمرده نشوند
export const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const WEAK = !IOS && ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3);
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
vec3 CustomToneMapping( vec3 color ) {
  vec3 c = NeutralToneMapping( color );
  c = pow( max( c, vec3( 0.0 ) ), vec3( 0.4545 ) );
  float l = dot( c, vec3( 0.299, 0.587, 0.114 ) );
  c = mix( vec3( l ), c, 1.0 );
  vec3 s = c * c * ( 3.0 - 2.0 * c ); c = mix( c, s, 0.30 );
  c += ( 1.0 - smoothstep( 0.0, 0.5, l ) ) * vec3( -0.012, 0.004, 0.03 ) + smoothstep( 0.5, 1.0, l ) * vec3( 0.022, 0.01, -0.02 );
  return pow( clamp( c, 0.0, 1.0 ), vec3( 2.2 ) );
}`);
