// Redirects the three model imports to the in-memory fakes (resolution hook).
const FAKES = new URL('./fakeModels.mjs', import.meta.url).href;
export async function resolve(specifier, context, next) {
  if (/\/models\/(User|UserSession|Notification)\.js$/.test(specifier)) {
    const name = specifier.match(/\/models\/(\w+)\.js$/)[1];
    return { url: `${FAKES}?model=${name}`, shortCircuit: true, format: 'module' };
  }
  return next(specifier, context);
}
export async function load(url, context, next) {
  if (url.startsWith(new URL('./fakeModels.mjs', import.meta.url).href) && url.includes('?model=')) {
    const name = new URL(url).searchParams.get('model');
    return { format: 'module', shortCircuit: true, source: `import m from '${new URL('./fakeModels.mjs', import.meta.url).href}'; export default m.${name};` };
  }
  return next(url, context);
}
