import crypto from 'crypto';

export async function DELETE(request) {
  try {
    const { fileId } = await request.json();

    if (!fileId) throw new Error('fileId is required');

    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;

    const response = await fetch(`https://api.imagekit.io/v1/files/${fileId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': 'Basic ' + Buffer.from(privateKey + ':').toString('base64'),
      },
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.message || 'Failed to delete image');
    }

    return Response.json({ success: true });
  } catch (err) {
    console.error('ImageKit delete error:', err.message);
    return Response.json({ error: err.message }, { status: 500 });
  }
}