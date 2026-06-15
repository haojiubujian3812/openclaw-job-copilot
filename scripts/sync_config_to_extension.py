"""
配置同步脚本 - 将主项目配置同步到浏览器插件

运行方式:
    python scripts/sync_config_to_extension.py

功能:
    1. 读取主项目配置 (config/app_config.py 和 .env)
    2. 生成插件配置文件 (extensions/boss-assistant/config.json)
    3. 支持双向同步
"""

import json
import os
import sys
from pathlib import Path
from typing import Any, Dict

# 添加项目根目录到路径
PROJECT_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(PROJECT_ROOT))


def read_env_file(env_path: Path) -> Dict[str, str]:
    """读取 .env 文件"""
    config = {}
    if not env_path.exists():
        return config

    with open(env_path, 'r', encoding='utf-8') as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith('#'):
                continue
            if '=' in line:
                key, value = line.split('=', 1)
                config[key.strip()] = value.strip().strip('"')

    return config


def read_app_config(config_path: Path) -> Dict[str, Any]:
    """读取 app_config.py 文件"""
    config = {}
    if not config_path.exists():
        return config

    with open(config_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # 简单解析 Python 配置文件
    for line in content.split('\n'):
        line = line.strip()
        if not line or line.startswith('#') or line.startswith('"""'):
            continue
        if '=' in line and not line.startswith('if'):
            parts = line.split('=', 1)
            if len(parts) == 2:
                key = parts[0].strip()
                value = parts[1].strip()
                # 解析值
                if value.startswith('"') and value.endswith('"'):
                    config[key] = value[1:-1]
                elif value == 'True':
                    config[key] = True
                elif value == 'False':
                    config[key] = False
                elif value.isdigit():
                    config[key] = int(value)
                elif value.replace('.', '').isdigit():
                    config[key] = float(value)
                else:
                    config[key] = value

    return config


def generate_extension_config(env_config: Dict, app_config: Dict) -> Dict:
    """生成插件配置"""
    return {
        # LLM 配置
        "llmApiKey": env_config.get('llm_api_key', ''),
        "llmModel": app_config.get('EASY_APPLY_MODEL', 'gemini-3.1-flash-lite'),
        "llmProvider": app_config.get('LLM_MODEL_TYPE', 'gemini'),

        # BOSS 直聘配置
        "bossAssistantEnabled": app_config.get('BOSS_ASSISTANT_ENABLED', True),
        "maxApply": app_config.get('BOSS_MAX_APPLIES', 50),
        "interval": app_config.get('BOSS_INTERVAL_SEC', 30),
        "threshold": app_config.get('BOSS_THRESHOLD', 70),

        # 自动打招呼
        "autoGreet": app_config.get('BOSS_AUTO_GREET', True),
        "smartFilter": app_config.get('BOSS_SMART_FILTER', True),
        "greetTemplate": app_config.get('BOSS_GREET_TEMPLATE', '您好，我对贵公司的{position}职位很感兴趣，我有{experience}年相关经验，期待有机会进一步沟通。'),

        # 筛选配置
        "keywordsInclude": app_config.get('BOSS_KEYWORDS_INCLUDE', ''),
        "companyBlacklist": app_config.get('BOSS_COMPANY_BLACKLIST', '外包,劳务派遣,人力中介'),
        "titleBlacklist": app_config.get('BOSS_TITLE_BLACKLIST', '销售,客服,地推'),

        # 延迟配置
        "randomDelay": app_config.get('BOSS_RANDOM_DELAY', True),
        "minDelay": app_config.get('BOSS_MIN_DELAY_SEC', 20),
        "maxDelay": app_config.get('BOSS_MAX_DELAY_SEC', 60),

        # 智联招聘配置
        "zhilianAssistantEnabled": app_config.get('ZHILIAN_ASSISTANT_ENABLED', False),

        # 调试模式
        "debugMode": app_config.get('DEBUG_MODE', False),

        # 简历信息
        "resumeText": "",
        "resumeName": "",
        "resumeExperience": "",
        "resumeSkills": ""
    }


def sync_to_extension():
    """同步配置到插件"""
    print("=" * 60)
    print("OpenClaw Job Copilot - 配置同步工具")
    print("=" * 60)
    print()

    # 读取配置
    env_path = PROJECT_ROOT / '.env'
    config_path = PROJECT_ROOT / 'config' / 'app_config.py'

    print(f"读取环境变量: {env_path}")
    env_config = read_env_file(env_path)
    print(f"  - 找到 {len(env_config)} 个配置项")

    print(f"读取应用配置: {config_path}")
    app_config = read_app_config(config_path)
    print(f"  - 找到 {len(app_config)} 个配置项")
    print()

    # 生成插件配置
    extension_config = generate_extension_config(env_config, app_config)

    # 保存到插件目录
    extension_dir = PROJECT_ROOT / 'extensions' / 'boss-assistant'
    extension_config_path = extension_dir / 'config.json'

    print(f"生成插件配置: {extension_config_path}")

    with open(extension_config_path, 'w', encoding='utf-8') as f:
        json.dump(extension_config, f, indent=2, ensure_ascii=False)

    print("[OK] Config sync completed!")
    print()

    # 显示配置摘要
    print("配置摘要:")
    print("-" * 40)
    print(f"  LLM 提供商: {extension_config['llmProvider']}")
    print(f"  LLM 模型: {extension_config['llmModel']}")
    print(f"  API Key: {'已配置' if extension_config['llmApiKey'] else '未配置'}")
    print(f"  BOSS 助手: {'启用' if extension_config['bossAssistantEnabled'] else '禁用'}")
    print(f"  最大投递数: {extension_config['maxApply']}")
    print(f"  投递间隔: {extension_config['interval']}秒")
    print(f"  匹配阈值: {extension_config['threshold']}%")
    print(f"  智能筛选: {'启用' if extension_config['smartFilter'] else '禁用'}")
    print(f"  自动打招呼: {'启用' if extension_config['autoGreet'] else '禁用'}")
    print()

    return extension_config


def sync_from_extension():
    """从插件同步配置到主项目"""
    print("=" * 60)
    print("从插件同步配置到主项目")
    print("=" * 60)
    print()

    extension_dir = PROJECT_ROOT / 'extensions' / 'boss-assistant'
    extension_config_path = extension_dir / 'config.json'

    if not extension_config_path.exists():
        print("❌ 插件配置文件不存在")
        return

    with open(extension_config_path, 'r', encoding='utf-8') as f:
        extension_config = json.load(f)

    # 更新 .env 文件
    env_path = PROJECT_ROOT / '.env'
    env_config = read_env_file(env_path)

    if extension_config.get('llmApiKey'):
        env_config['llm_api_key'] = extension_config['llmApiKey']

    # 写回 .env
    with open(env_path, 'w', encoding='utf-8') as f:
        for key, value in env_config.items():
            f.write(f'{key}="{value}"\n')

    print("✅ 配置已同步到主项目")


def main():
    import argparse

    parser = argparse.ArgumentParser(description='配置同步工具')
    parser.add_argument('--to-extension', action='store_true', help='同步到插件')
    parser.add_argument('--from-extension', action='store_true', help='从插件同步')
    parser.add_argument('--watch', action='store_true', help='监听配置变化')

    args = parser.parse_args()

    if args.from_extension:
        sync_from_extension()
    elif args.watch:
        print("监听配置变化... (按 Ctrl+C 停止)")
        try:
            import time
            last_mtime = 0
            while True:
                config_path = PROJECT_ROOT / 'config' / 'app_config.py'
                env_path = PROJECT_ROOT / '.env'

                current_mtime = max(
                    config_path.stat().st_mtime if config_path.exists() else 0,
                    env_path.stat().st_mtime if env_path.exists() else 0
                )

                if current_mtime > last_mtime:
                    print(f"\n[{time.strftime('%H:%M:%S')}] 检测到配置变化，正在同步...")
                    sync_to_extension()
                    last_mtime = current_mtime

                time.sleep(2)
        except KeyboardInterrupt:
            print("\n停止监听")
    else:
        # 默认同步到插件
        sync_to_extension()


if __name__ == '__main__':
    main()
