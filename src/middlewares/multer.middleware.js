import multer from "multer";
import { tmpdir } from "node:os";
import { unlink } from "node:fs/promises";
import { ApiError } from "../utils/ApiError.js";

// Keep per-request files out of the static directory. Multer randomizes filenames.
const incoming = multer({
    dest: tmpdir(),
    limits: { files: 2, fileSize: 50 * 1024 * 1024, fields: 12, fieldSize: 16384 },
    fileFilter(req, file, cb) {
        const valid = file.fieldname === "videoFile" ? /^video\// : /^image\/(jpeg|png|webp|gif)$/;
        if (!valid.test(file.mimetype)) return cb(new ApiError(400, "Unsupported media type"));
        cb(null, true);
    }
});

function cleanAfter(handler) {
    return (req, res, next) => {
        handler(req, res, err => {
            res.once("close", () => {
                const files = req.file ? [req.file] : Object.values(req.files || {}).flat();
                for (const file of files) unlink(file.path).catch(() => {});
            });
            next(err);
        });
    };
}
export const upload = {
    single: name => cleanAfter(incoming.single(name)),
    fields: fields => cleanAfter(incoming.fields(fields)),
    none: () => incoming.none()
};
