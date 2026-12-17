export default {
 base:'./',
 optimizeDeps:{include:['three','three/addons/loaders/HDRLoader.js','three/addons/lights/SunLight.js']},
 server:{hmr:false,watch:{ignored:['**/review/**','**/refs/**','**/evidence/**']}},
 build:{chunkSizeWarningLimit:1550}
}

