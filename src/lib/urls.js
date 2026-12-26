export function appUrl(path = '') {
  const baseUrl = import.meta.env.BASE_URL;
  const normalizedPath = path.replace(/^\/+/, '');

  if (baseUrl !== '/' && normalizedPath.startsWith(baseUrl.slice(1))) {
    return `${baseUrl}${normalizedPath.slice(baseUrl.length - 1)}`;
  }

  return `${baseUrl}${normalizedPath}`;
}
