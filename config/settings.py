"""
OpenClaw Job Copilot - 配置管理模块

使用 Pydantic Settings 进行配置管理，支持：
- 环境变量自动加载
- 配置验证
- 类型转换
- 敏感信息加密（可选）

运行方式:
    from config.settings import settings
    print(settings.LLM_API_KEY)
"""

import os
import sys
from pathlib import Path
from typing import List, Optional
from functools import lru_cache

# 尝试导入 pydantic_settings
try:
    from pydantic_settings import BaseSettings, SettingsConfigDict
except ImportError:
    print("[Warning] pydantic-settings not installed. Using fallback config.")
    BaseSettings = object
    SettingsConfigDict = dict


class Settings(BaseSettings):
    """
    OpenClaw 全局配置类

    配置优先级（从高到低）：
    1. 环境变量
    2. .env 文件
    3. 默认值
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"  # 忽略额外字段
    )

    # ==================== 职位平台配置 ====================
    JOB_SITE: str = "linkedin"
    MAX_APPLIES_NUM: int = 10
    HEADLESS_MODE: bool = False
    DEBUG_MODE: bool = False

    # ==================== 申请模式配置 ====================
    MONKEY_MODE: bool = False
    TEST_MODE: bool = True
    COLLECT_INFO_MODE: bool = False
    UPLOAD_RESUME: bool = True
    EASY_APPLY_ONLY_MODE: bool = True
    IS_PREMIUM: bool = False
    LINKEDIN_RECOMMENDED_JOBS_MODE: bool = False
    LINKEDIN_TOP_APPLICANT_JOBS_MODE: bool = False
    RESTART_EVERY_DAY: bool = False

    # ==================== 简历配置 ====================
    READY_MADE_RESUME_PATH: str = ""
    READY_MADE_PHOTO_PATH: str = ""
    RESUME_STYLE: str = "FAANGPath"

    # ==================== 阈值配置 ====================
    JOB_IS_INTERESTING_THRESH: int = 70
    MINIMUM_WAIT_TIME_SEC: int = 10

    # ==================== 速率限制配置 ====================
    FREE_TIER: bool = True
    FREE_TIER_RPM_LIMIT: int = 15

    # ==================== 日志配置 ====================
    DASHBOARD_OUTPUT_APP_LOGS: bool = True
    MINIMUM_LOG_LEVEL: str = "INFO"

    # ==================== LLM 配置 ====================
    LLM_MODEL_TYPE: str = "gemini"
    EASY_APPLY_MODEL: str = "gemini-3.1-flash-lite"
    APPLY_AGENT_MODEL: str = "gemini-3.1-flash-lite"
    TEMPERATURE: float = 0.4

    # ==================== BOSS 直聘插件配置 ====================
    BOSS_ASSISTANT_ENABLED: bool = True
    BOSS_MAX_APPLIES: int = 50
    BOSS_INTERVAL_SEC: int = 30
    BOSS_THRESHOLD: int = 70
    BOSS_AUTO_GREET: bool = True
    BOSS_SMART_FILTER: bool = True
    BOSS_GREET_TEMPLATE: str = "您好，我对贵公司的{position}职位很感兴趣，我有{experience}年相关经验，期待有机会进一步沟通。"
    BOSS_KEYWORDS_INCLUDE: str = ""
    BOSS_COMPANY_BLACKLIST: str = "外包,劳务派遣,人力中介"
    BOSS_TITLE_BLACKLIST: str = "销售,客服,地推"
    BOSS_RANDOM_DELAY: bool = True
    BOSS_MIN_DELAY_SEC: int = 20
    BOSS_MAX_DELAY_SEC: int = 60

    # ==================== 智联招聘配置 ====================
    ZHILIAN_ASSISTANT_ENABLED: bool = False

    # ==================== 重试配置 ====================
    MAX_RETRIES: int = 3
    RETRY_DELAYS: List[int] = [1, 5, 30]
    CLICK_TIMEOUT_MS: int = 10000
    CLICK_MAX_RETRIES: int = 3

    # ==================== YAML 缓存配置 ====================
    YAML_CACHE_ENABLED: bool = True
    YAML_FLUSH_INTERVAL_SEC: int = 60

    def get_llm_api_key(self) -> str:
        """获取 LLM API Key（兼容旧代码）"""
        return os.getenv("llm_api_key", "")

    def get_linkedin_credentials(self) -> tuple:
        """获取 LinkedIn 凭据（兼容旧代码）"""
        return (
            os.getenv("linkedin_email", ""),
            os.getenv("linkedin_password", "")
        )

    def get_boss_credentials(self) -> tuple:
        """获取 BOSS 直聘凭据（兼容旧代码）"""
        return (
            os.getenv("boss_phone", ""),
            os.getenv("boss_password", "")
        )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """
    获取全局配置单例

    使用 lru_cache 确保配置只加载一次
    """
    return Settings()


# 全局配置实例
settings = get_settings()


def reload_settings() -> Settings:
    """
    重新加载配置（清除缓存）
    """
    get_settings.cache_clear()
    global settings
    settings = get_settings()
    return settings
