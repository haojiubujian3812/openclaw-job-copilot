# -*- coding: utf-8 -*-
"""
生成插件图标

运行方式:
    python scripts/generate_icons.py
"""

from PIL import Image, ImageDraw
from pathlib import Path

def create_icon(size: int, output_path: Path):
    """创建指定尺寸的图标"""
    # 创建图像
    img = Image.new('RGBA', (size, size), (0, 190, 170, 255))  # #00beaa 背景
    draw = ImageDraw.Draw(img)

    # 绘制圆形背景
    margin = size // 8
    draw.ellipse(
        [margin, margin, size - margin, size - margin],
        fill=(255, 255, 255, 255)
    )

    # 绘制靶心图案
    center = size // 2
    radius = size // 4

    # 外圈
    draw.ellipse(
        [center - radius, center - radius, center + radius, center + radius],
        outline=(0, 190, 170, 255),
        width=max(2, size // 32)
    )

    # 中圈
    r2 = radius * 2 // 3
    draw.ellipse(
        [center - r2, center - r2, center + r2, center + r2],
        outline=(0, 190, 170, 255),
        width=max(1, size // 48)
    )

    # 内圈（实心）
    r3 = radius // 3
    draw.ellipse(
        [center - r3, center - r3, center + r3, center + r3],
        fill=(0, 190, 170, 255)
    )

    # 保存图像
    img.save(output_path, 'PNG')
    print(f"[OK] Generated: {output_path}")


def main():
    # 设置输出目录
    icons_dir = Path(__file__).parent.parent / 'extensions' / 'boss-assistant' / 'assets' / 'icons'
    icons_dir.mkdir(parents=True, exist_ok=True)

    # 生成不同尺寸的图标
    sizes = [16, 48, 128]

    print("Generating plugin icons...")
    print()

    for size in sizes:
        output_path = icons_dir / f'icon{size}.png'
        create_icon(size, output_path)

    print()
    print("[Done] Icons generated successfully!")


if __name__ == '__main__':
    try:
        from PIL import Image, ImageDraw
        main()
    except ImportError:
        print("[Error] Pillow library not found, installing...")
        import subprocess
        subprocess.run(['pip', 'install', 'Pillow'], check=True)
        print("[OK] Pillow installed, please run this script again")
