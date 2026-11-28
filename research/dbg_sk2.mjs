import fs from 'fs';
const src=fs.readFileSync('sk2_test.mjs','utf8').split("const syms=")[0];
fs.writeFileSync('/tmp/td/sk2_lib.mjs',src+"export {run,resample,flip,gsim};");
