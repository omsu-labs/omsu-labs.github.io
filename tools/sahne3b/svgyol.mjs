// SVGLoader DOMParser ister; tarayıcısız denemede aynı yolu küçük bir çözücüyle verir
import { JSDOM } from 'jsdom'; import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
globalThis.DOMParser = new JSDOM().window.DOMParser; export const svgYol = null;
