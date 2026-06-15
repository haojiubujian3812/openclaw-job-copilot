"""
表单处理基类模块

提供通用的表单处理框架，供 LinkedIn、Indeed 等平台复用。
"""

import logging
from abc import ABC, abstractmethod
from dataclasses import dataclass
from enum import Enum
from typing import Any, Dict, List, Optional

# 使用标准 logging 模块，避免依赖项目特定的 logger_config
logger = logging.getLogger(__name__)


class FormFieldType(Enum):
    """表单字段类型"""
    TEXT = "text"  # 文本输入框
    TEXTAREA = "textarea"  # 多行文本
    SELECT = "select"  # 下拉选择
    CHECKBOX = "checkbox"  # 多选框
    RADIO = "radio"  # 单选框
    FILE = "file"  # 文件上传
    DATE = "date"  # 日期选择
    PHONE = "phone"  # 电话号码
    EMAIL = "email"  # 邮箱


@dataclass
class FormField:
    """表单字段定义"""
    name: str  # 字段名称
    field_type: FormFieldType  # 字段类型
    label: str  # 显示标签
    required: bool = False  # 是否必填
    options: Optional[List[str]] = None  # 选项列表（用于 select/radio/checkbox）
    placeholder: Optional[str] = None  # 占位符
    max_length: Optional[int] = None  # 最大长度
    min_value: Optional[Any] = None  # 最小值（用于数字/日期）
    max_value: Optional[Any] = None  # 最大值
    validator: Optional[str] = None  # 验证器名称
    error_message: Optional[str] = None  # 错误信息


@dataclass
class FormSection:
    """表单区块定义"""
    title: str  # 区块标题
    fields: List[FormField]  # 字段列表
    required: bool = True  # 区块是否必填
    repeat: bool = False  # 是否可重复（如工作经历）


@dataclass
class FormProcessingResult:
    """表单处理结果"""
    success: bool
    filled_count: int = 0
    skipped_count: int = 0
    failed_fields: List[str] = None
    error_message: Optional[str] = None

    def __post_init__(self):
        if self.failed_fields is None:
            self.failed_fields = []


class BaseFormProcessor(ABC):
    """
    表单处理基类

    提供通用的表单处理逻辑，子类只需实现平台特定的方法。

    使用方式：
        class LinkedInFormProcessor(BaseFormProcessor):
            async def _click_field(self, selector: str) -> bool:
                ...

        processor = LinkedInFormProcessor(page)
        result = await processor.process_form(sections)
    """

    def __init__(self, page: Any):
        """
        初始化表单处理器

        Args:
            page: Playwright Page 对象
        """
        self.page = page
        self._filled_fields: Dict[str, bool] = {}
        self._skipped_fields: List[str] = []

    async def process_form(self, sections: List[FormSection]) -> FormProcessingResult:
        """
        处理整个表单

        Args:
            sections: 表单区块列表

        Returns:
            FormProcessingResult: 处理结果
        """
        result = FormProcessingResult(success=True)
        logger.info(f"Processing form with {len(sections)} sections")

        for section in sections:
            try:
                section_result = await self._process_section(section)
                result.filled_count += section_result.filled_count
                result.skipped_count += section_result.skipped_count
                result.failed_fields.extend(section_result.failed_fields)
            except Exception as e:
                logger.error(f"Error processing section '{section.title}': {e}")
                result.success = False
                result.error_message = str(e)

        logger.info(
            f"Form processing complete: {result.filled_count} filled, "
            f"{result.skipped_count} skipped, {len(result.failed_fields)} failed"
        )
        return result

    async def _process_section(self, section: FormSection) -> FormProcessingResult:
        """
        处理单个表单区块

        Args:
            section: 表单区块

        Returns:
            FormProcessingResult: 处理结果
        """
        result = FormProcessingResult(success=True)

        for field in section.fields:
            try:
                success = await self._process_field(field)
                if success:
                    result.filled_count += 1
                else:
                    result.skipped_count += 1
                    result.failed_fields.append(field.name)
            except Exception as e:
                logger.warning(f"Failed to process field '{field.name}': {e}")
                result.skipped_count += 1
                result.failed_fields.append(field.name)

        return result

    @abstractmethod
    async def _process_field(self, field: FormField) -> bool:
        """
        处理单个字段（抽象方法，子类必须实现）

        Args:
            field: 字段定义

        Returns:
            bool: 是否成功处理
        """
        pass

    @abstractmethod
    async def _fill_text_field(self, selector: str, value: str) -> bool:
        """
        填写文本字段（抽象方法）

        Args:
            selector: CSS 选择器
            value: 要填写的值

        Returns:
            bool: 是否成功
        """
        pass

    @abstractmethod
    async def _select_option(self, selector: str, value: str) -> bool:
        """
        选择选项（抽象方法）

        Args:
            selector: CSS 选择器
            value: 选项值

        Returns:
            bool: 是否成功
        """
        pass

    @abstractmethod
    async def _check_option(self, selector: str, checked: bool) -> bool:
        """
        勾选/取消勾选（抽象方法）

        Args:
            selector: CSS 选择器
            checked: 是否勾选

        Returns:
            bool: 是否成功
        """
        pass

    @abstractmethod
    async def _upload_file(self, selector: str, file_path: str) -> bool:
        """
        上传文件（抽象方法）

        Args:
            selector: CSS 选择器
            file_path: 文件路径

        Returns:
            bool: 是否成功
        """
        pass

    def _is_field_filled(self, field_name: str) -> bool:
        """检查字段是否已填写"""
        return self._filled_fields.get(field_name, False)

    def _mark_field_filled(self, field_name: str) -> None:
        """标记字段已填写"""
        self._filled_fields[field_name] = True

    def _get_filled_count(self) -> int:
        """获取已填写字段数"""
        return sum(1 for v in self._filled_fields.values() if v)
