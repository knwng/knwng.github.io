"""Upload original gallery photos to the site's Cloudflare R2 bucket."""

import argparse
import base64
from concurrent.futures import ThreadPoolExecutor, as_completed
import hashlib
import os
from pathlib import Path
import sys
from urllib.parse import urlsplit

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError, ProfileNotFound


BUCKET = "knwng-github-io"
IMAGE_TYPES = {
    ".avif": "image/avif",
    ".gif": "image/gif",
    ".jpeg": "image/jpeg",
    ".jpg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}


def upload_photo(client, path: Path, key: str) -> str:
    with path.open("rb") as photo:
        size = os.fstat(photo.fileno()).st_size
        digest = hashlib.file_digest(photo, lambda: hashlib.md5(usedforsecurity=False))
        photo.seek(0)

        status = "Uploaded"
        try:
            client.put_object(
                Bucket=BUCKET,
                Key=key,
                Body=photo,
                ContentLength=size,
                ContentType=IMAGE_TYPES[path.suffix.lower()],
                ContentMD5=base64.b64encode(digest.digest()).decode("ascii"),
                IfNoneMatch="*",
            )
        except ClientError as error:
            if error.response["ResponseMetadata"]["HTTPStatusCode"] != 412:
                raise
            status = "Already uploaded"

    remote = client.head_object(Bucket=BUCKET, Key=key)
    if remote["ContentLength"] != size or remote["ETag"].strip('"') != digest.hexdigest():
        raise ValueError("R2 object size or MD5 differs from the local file")
    return status


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="Directory containing the original photos")
    parser.add_argument("--album", help="R2 folder name under gallery/ (defaults to the directory name in lowercase, with hyphens for spaces)")
    parser.add_argument("--profile", default="r2", help="Local AWS CLI profile (default: r2)")
    parser.add_argument("--dry-run", action="store_true", help="Print the destination keys without uploading")
    args = parser.parse_args()

    directory = args.directory.expanduser().resolve()
    if not directory.is_dir():
        parser.error(f"Photo directory does not exist: {directory}")
    album = args.album if args.album is not None else "-".join(directory.name.lower().split())
    if not album.strip() or album in (".", "..") or "/" in album or "\\" in album:
        parser.error("Album must be a single folder name")

    prefix = f"gallery/{album}/"
    photos = {
        path: prefix + path.relative_to(directory).as_posix()
        for path in sorted(directory.rglob("*"))
        if path.suffix.lower() in IMAGE_TYPES and path.is_file() and not path.is_symlink()
    }
    if not photos:
        parser.error(f"No supported photos found in {directory}")

    print(f"{len(photos)} photos to s3://{BUCKET}/{prefix}", flush=True)
    if args.dry_run:
        print(*photos.values(), sep="\n")
        return 0

    try:
        session = boto3.Session(profile_name=args.profile, region_name="auto")
        client = session.client(
            "s3",
            config=Config(
                request_checksum_calculation="when_required",
                retries={"mode": "standard", "total_max_attempts": 4},
                s3={"addressing_style": "path"},
            ),
        )
        endpoint = urlsplit(client.meta.endpoint_url)
        if (
            endpoint.scheme != "https"
            or not (endpoint.hostname or "").endswith(".r2.cloudflarestorage.com")
            or endpoint.path not in ("", "/")
        ):
            parser.error(f"Set the Cloudflare R2 account endpoint in AWS profile {args.profile!r}")
        client.list_objects_v2(Bucket=BUCKET, Prefix=prefix, MaxKeys=1)
    except ProfileNotFound:
        parser.error(f"AWS profile {args.profile!r} is missing. Configure it locally before uploading.")
    except ClientError as error:
        print(f"R2 bucket access failed: {error.response['Error']['Code']}", file=sys.stderr)
        return 1
    except BotoCoreError as error:
        print(f"R2 connection failed: {error}", file=sys.stderr)
        return 1

    failed = 0
    with ThreadPoolExecutor(max_workers=4) as pool:
        uploads = {pool.submit(upload_photo, client, path, key): key for path, key in photos.items()}
        for upload in as_completed(uploads):
            key = uploads[upload]
            try:
                print(f"{upload.result()}: {key}", flush=True)
            except ClientError as error:
                failed += 1
                print(f"Failed: {key}: {error.response['Error']['Code']}", file=sys.stderr)
            except (BotoCoreError, OSError, ValueError) as error:
                failed += 1
                print(f"Failed: {key}: {error}", file=sys.stderr)

    print(f"Verified {len(photos) - failed} of {len(photos)} photos")
    return int(failed > 0)


if __name__ == "__main__":
    sys.exit(main())
