"""Install an existing local build and update only this exhibit's cache key."""

import argparse
import hashlib
import json
import shutil
import subprocess
import tempfile
from pathlib import Path


def install(name, output, checkout):
    catalog = checkout / "src/gallery/catalog.json"
    text = catalog.read_text(encoding="utf-8")
    (entry,) = (item for item in json.loads(text) if item["file"] == name)
    old_key = json.dumps(entry["version"])
    if text.count(old_key) != 1:
        raise ValueError("Cannot update a shared or missing cache key")
    assets = checkout / "public/gallery"
    files = []
    digest = hashlib.sha256()
    for folder, ext, signature in [
        ("models", "glb", b"glTF"),
        ("ar", "usdz", b"PK\x03\x04"),
        ("posters", "webp", b"RIFF"),
    ]:
        source = output / "Delivery" / f"{name}.{ext}"
        data = source.read_bytes()
        if not data.startswith(signature):
            raise ValueError(f"Invalid file type for {source}")
        digest.update(data)
        destination = assets / folder / source.name
        if not destination.parent.is_dir():
            raise FileNotFoundError(destination.parent)
        files.append((source, destination))
    subprocess.run(["usdchecker", "--arkit", str(files[1][0])], check=True)
    version = digest.hexdigest()[:12]
    with tempfile.TemporaryDirectory(dir=assets) as temp:
        for source, _ in files:
            shutil.copyfile(source, Path(temp) / source.name)
        for source, destination in files:
            (Path(temp) / source.name).replace(destination)
    catalog.write_text(text.replace(old_key, json.dumps(version)), encoding="utf-8")
    print(name, version)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scene", choices=["blackSwan", "trolleyProblem", "rousseauBust", "owlOfMinerva", "berkeleysTree"])
    parser.add_argument("output", type=Path)
    parser.add_argument("checkout", type=Path)
    args = parser.parse_args()
    install(args.scene, args.output, args.checkout)
