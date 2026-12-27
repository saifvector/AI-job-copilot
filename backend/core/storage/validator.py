import io
import zipfile
from pathlib import Path
from typing import Tuple

from core.exceptions import BadRequestException

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

_ALLOWED_EXTENSIONS = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}

_EXECUTABLE_SIGNATURES = (
    b"MZ",
    b"\x7fELF",
    b"\xfe\xed\xfa\xce",
    b"\xfe\xed\xfa\xcf",
    b"\xcf\xfa\xed\xfe",
    b"\xca\xfe\xba\xbe",
)

_IMAGE_SIGNATURES = (
    b"\x89PNG\r\n\x1a\n",
    b"\xff\xd8\xff",
    b"GIF87a",
    b"GIF89a",
    b"BM",
)


class FileValidator:
    """Security validator for uploaded resume files (size, extension, magic bytes)."""

    @staticmethod
    def validate_resume_file(
        filename: str,
        content_type: str,
        content: bytes,
    ) -> Tuple[str, str]:
        if not content:
            raise BadRequestException("Uploaded file is empty.")

        if len(content) > MAX_FILE_SIZE_BYTES:
            raise BadRequestException("File exceeds maximum allowed limit of 10 MB.")

        ext = Path(filename or "").suffix.lower()
        if ext not in _ALLOWED_EXTENSIONS:
            raise BadRequestException(
                f"Unsupported extension '{ext or 'none'}'. Only .pdf and .docx files are allowed."
            )

        for sig in _EXECUTABLE_SIGNATURES:
            if content.startswith(sig):
                raise BadRequestException("Executable files are strictly prohibited.")

        for sig in _IMAGE_SIGNATURES:
            if content.startswith(sig):
                raise BadRequestException("Image files are not allowed as resumes.")

        if ext == ".pdf":
            if not content.lstrip().startswith(b"%PDF"):
                raise BadRequestException("File appears to be a corrupt or invalid PDF document.")
        elif ext == ".docx":
            if not content.startswith(b"PK\x03\x04"):
                raise BadRequestException("File is not a valid Microsoft Word (.docx) document.")
            try:
                with zipfile.ZipFile(io.BytesIO(content), "r") as zf:
                    names = set(zf.namelist())
                    if "[Content_Types].xml" not in names or "word/document.xml" not in names:
                        raise BadRequestException(
                            "File is not a valid Microsoft Word (.docx) document."
                        )
            except BadRequestException:
                raise
            except Exception as exc:
                raise BadRequestException(
                    "File is not a valid Microsoft Word (.docx) document."
                ) from exc

        return ext, _ALLOWED_EXTENSIONS[ext]
