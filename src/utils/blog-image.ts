export const resolveBlogImage = (image: string, basePath: string): string => {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(image)) {
    return image;
  }

  return `${basePath}${image.replace(/^\/+/, '')}`;
};
