const multer = require('multer');
const { z } = require('zod');
const {
  BadRequestError,
  UnsupportedMediaTypeError,
} = require('../errors/app-error');
const { GRADES, GENRES, MIN_PRICE, MAX_PRICE } = require('../constants/photo-card.constants');

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_FIELD_SIZE_BYTES = 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const integerField = z
  .string()
  .regex(/^-?\d+$/)
  .transform(Number)
  .refine(Number.isSafeInteger);

const photoCardFieldsSchema = z.object({
  name: z.string(),
  minimumPrice: integerField.pipe(z.number().min(MIN_PRICE).max(MAX_PRICE)),
  grade: z.enum(GRADES),
  issuedQuantity: integerField.pipe(z.number().min(1).max(10)),
  genre: z.enum(GENRES),
  description: z.string(),
});

const uploadPhotoCard = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    fieldSize: MAX_FIELD_SIZE_BYTES,
    files: 1,
    fields: 6,
    parts: 7,
  },
}).single('image');

function getSingleFormValue(fields, name) {
  const value = fields[name];
  if (typeof value !== 'string') {
    throw new BadRequestError(`'${name}' 필드는 한 번만 제공해야 합니다.`, 'VALIDATION_ERROR');
  }
  return value;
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

function parsePhotoCardUpload(req, res, next) {
  if (!req.is('multipart/form-data')) {
    return next(
      new UnsupportedMediaTypeError(
        '포토카드 발행 요청은 multipart/form-data 형식이어야 합니다.',
      ),
    );
  }

  uploadPhotoCard(req, res, (error) => {
    if (error) {
      if (error instanceof multer.MulterError) {
        const message = error.code === 'LIMIT_FILE_SIZE'
          ? '사진 파일은 5 MB 이하여야 합니다.'
          : 'multipart/form-data 입력을 확인해 주세요.';
        return next(new BadRequestError(message, 'VALIDATION_ERROR'));
      }
      return next(error);
    }

    try {
      if (!req.file) {
        throw new BadRequestError('사진 파일을 확인해 주세요.', 'VALIDATION_ERROR');
      }

      const fields = photoCardFieldsSchema.parse({
        name: getSingleFormValue(req.body, 'name'),
        minimumPrice: getSingleFormValue(req.body, 'minimumPrice'),
        grade: getSingleFormValue(req.body, 'grade'),
        issuedQuantity: getSingleFormValue(req.body, 'issuedQuantity'),
        genre: getSingleFormValue(req.body, 'genre'),
        description: getSingleFormValue(req.body, 'description'),
      });
      const imageFormat = detectImageFormat(req.file.buffer);

      if (!imageFormat) {
        throw new UnsupportedMediaTypeError('JPEG, PNG 또는 WebP 사진을 업로드해 주세요.');
      }

      req.photoCardInput = {
        ...fields,
        imageBuffer: req.file.buffer,
        imageExtension: imageFormat.extension,
      };
      return next();
    } catch (validationError) {
      if (validationError instanceof TypeError) {
        return next(new BadRequestError('multipart/form-data 입력을 확인해 주세요.', 'VALIDATION_ERROR'));
      }
      return next(validationError);
    }
  });
}

module.exports = { parsePhotoCardUpload };
