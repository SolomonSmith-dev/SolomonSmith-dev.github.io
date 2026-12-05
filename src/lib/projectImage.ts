// The project screenshots stay in assets/img/projects/, where the Jekyll site
// had them. Vite copies each one into the build under a hashed name; the
// static-files integration also keeps the old addresses.

const urls = import.meta.glob<string>('../../assets/img/projects/*', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** The built URL of a screenshot. A missing file fails the build. */
export function projectImageUrl(file: string): string {
  const url = urls[`../../assets/img/projects/${file}`];
  if (!url) {
    throw new Error(`No screenshot assets/img/projects/${file}`);
  }
  return url;
}
