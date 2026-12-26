export const COURSE_IMAGES = [
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80'
];

const BLOCKED_IMAGE_HOSTS = new Set(['maennche.com', 'www.maennche.com']);

export function getCourseImage(course, index = 0) {
  const fallback = COURSE_IMAGES[index % COURSE_IMAGES.length];
  if (!course.thumbnail_url) return fallback;

  try {
    const url = new URL(course.thumbnail_url);
    return BLOCKED_IMAGE_HOSTS.has(url.hostname) ? fallback : course.thumbnail_url;
  } catch {
    return fallback;
  }
}

export function handleCourseImageError(event) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = COURSE_IMAGES[0];
}
