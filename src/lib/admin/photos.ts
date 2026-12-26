// The file type a browser reports comes from the file's name, so also check that it opens as a picture.
export async function findUnreadablePhoto(files: File[]): Promise<string | null> {
  for (const file of files) {
    try {
      (await createImageBitmap(file)).close()
    } catch {
      return file.name
    }
  }
  return null
}
