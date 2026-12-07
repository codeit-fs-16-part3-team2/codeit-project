const { Readable } = require('node:stream');
const { z } = require('zod');
const {
  BadRequestError,
  UnsupportedMediaTypeError,
} = require('../errors/app-error');
const { GRADES, GENRES, MIN_PRICE, MAX_PRICE } = require('../constants/photo-card.constants');

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_MULTIPART_REQUEST_BYTES = MAX_IMAGE_SIZE_BYTES + 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

class MultipartTooLargeError extends Error {}

const integerField = z
  .string()
  .regex(/^-?\d+$/)
  .transform(Number)
  .refine(Number.isSafeInteger);

const photoCardFieldsSchema = z.object({
  name: z.string(),
  minimumPrice: integerField.pipe(z.number().min(MIN_PRICE).max(MAX_PRICE)),
  grade: z.enum(GRADES),
  issuedQuantity: integerField.pipe(z.number().min(1).max(2147483647)),
  genre: z.enum(GENRES),
  description: z.string(),
});

function readMultipartForm(req) {
  let rejectOversizedRequest;
  const oversizedRequest = new Promise((_, reject) => {
    rejectOversizedRequest = reject;
  });
  let requestSize = 0;
  const body = Readable.toWeb(req).pipeThrough(new TransformStream({
    transform(chunk, controller) {
      requestSize += chunk.byteLength;
      if (requestSize > MAX_MULTIPART_REQUEST_BYTES) {
        const error = new MultipartTooLargeError();
        rejectOversizedRequest(error);
        controller.error(error);
        return;
      }

      controller.enqueue(chunk);
    },
  }));
  const request = new Request('http://localhost/', {
    method: 'POST',
    headers: { 'content-type': req.get('content-type') },
    body,
    duplex: 'half',
  });

  return Promise.race([request.formData(), oversizedRequest]);
}

function getSingleFormValue(formData, name) {
  const values = formData.getAll(name);
  if (values.length !== 1) {
    throw new BadRequestError(`'${name}' 필드는 한 번만 제공해야 합니다.`, 'VALIDATION_ERROR');
  }
  return values[0];
}

function isUploadedFile(value) {
  return value !== null
    && typeof value === 'object'
    && typeof value.arrayBuffer === 'function'
    && typeof value.size === 'number'
    && typeof value.type === 'string';
}

function detectImageFormat(buffer) {
  if (
    buffer.length >= 3
    && buffer[0] === 0xff
    && buffer[1] === 0xd8
    && buffer[2] === 0xff
  ) {
    return { extension: 'jpg' };
  }

  if (
    buffer.length >= 8
    && buffer.subarray(0, 8).equals(PNG_SIGNATURE)
  ) {
    return { extension: 'png' };
  }

  if (
    buffer.length >= 12
    && buffer.toString('ascii', 0, 4) === 'RIFF'
    && buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { extension: 'webp' };
  }

  return null;
}

async function parsePhotoCardUpload(req, _res, next) {
  if (!req.is('multipart/form-data')) {
    return next(
      new UnsupportedMediaTypeError(
        '포토카드 발행 요청은 multipart/form-data 형식이어야 합니다.',
      ),
    );
  }

  try {
    const formData = await readMultipartForm(req);
    const image = getSingleFormValue(formData, 'image');
    if (!isUploadedFile(image)) {
      throw new BadRequestError('사진 파일을 확인해 주세요.', 'VALIDATION_ERROR');
    }
    if (image.size > MAX_IMAGE_SIZE_BYTES) {
      throw new BadRequestError('사진 파일은 5 MB 이하여야 합니다.', 'VALIDATION_ERROR');
    }

    const fields = photoCardFieldsSchema.parse({
      name: getSingleFormValue(formData, 'name'),
      minimumPrice: getSingleFormValue(formData, 'minimumPrice'),
      grade: getSingleFormValue(formData, 'grade'),
      issuedQuantity: getSingleFormValue(formData, 'issuedQuantity'),
      genre: getSingleFormValue(formData, 'genre'),
      description: getSingleFormValue(formData, 'description'),
    });
    const imageBuffer = Buffer.from(await image.arrayBuffer());
    const imageFormat = detectImageFormat(imageBuffer);

    if (!imageFormat) {
      throw new UnsupportedMediaTypeError('JPEG, PNG 또는 WebP 사진을 업로드해 주세요.');
    }

    req.photoCardInput = {
      ...fields,
      imageBuffer,
      imageExtension: imageFormat.extension,
    };
    return next();
  } catch (error) {
    if (error instanceof MultipartTooLargeError) {
      return next(new BadRequestError('업로드 요청 크기가 너무 큽니다.', 'VALIDATION_ERROR'));
    }
    if (error instanceof TypeError) {
      return next(new BadRequestError('multipart/form-data 입력을 확인해 주세요.', 'VALIDATION_ERROR'));
    }
    return next(error);
  }
}

module.exports = { parsePhotoCardUpload };
