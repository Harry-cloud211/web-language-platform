import { Router } from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { requireAuth } from '../middleware/auth.js';
import { ApiError, ok } from '../utils/response.js';

const router = Router();

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const dir = path.join(config.uploadDir, new Date().toISOString().slice(0, 7));
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, name);
  },
});

const IMAGE_TYPES = /image\/(png|jpe?g|gif|webp|bmp)/i;

const uploadImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (!IMAGE_TYPES.test(file.mimetype)) return cb(new ApiError('仅支持 jpg/png/gif/webp 图片'));
    cb(null, true);
  },
});

const uploadFile = multer({
  storage,
  limits: { fileSize: 30 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const allow = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.txt', '.zip', '.rar', '.mp4', '.mp3'];
    if (!allow.includes(ext)) return cb(new ApiError(`不支持的文件类型：${ext || '未知'}`));
    cb(null, true);
  },
});

const toUrl = (file) => `/uploads/${path.relative(config.uploadDir, file.path).split(path.sep).join('/')}`;

router.use(requireAuth);

/** 图片上传：富文本插图、封面、头像 */
router.post('/image', (req, res, next) => {
  uploadImage.single('file')(req, res, (err) => {
    if (err) return next(err);
    if (!req.file) return next(new ApiError('未接收到文件'));
    ok(res, { url: toUrl(req.file), name: req.file.originalname }, '上传成功');
  });
});

/** 教学资料文件上传 */
router.post('/file', (req, res, next) => {
  uploadFile.single('file')(req, res, (err) => {
    if (err) return next(err);
    if (!req.file) return next(new ApiError('未接收到文件'));
    ok(res, { url: toUrl(req.file), name: req.file.originalname, size: req.file.size }, '上传成功');
  });
});

export default router;
