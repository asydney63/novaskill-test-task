"""Точка входа: Telegram-бот на aiogram 3, long polling."""
from __future__ import annotations

import asyncio
import logging
import sys

from aiogram import Bot, Dispatcher, F
from aiogram.client.default import DefaultBotProperties
from aiogram.types import Message

from .config import Config
from .handler import process_message
from .storage import Storage, build_storage

log = logging.getLogger("iloyou_bot")


def create_dispatcher(storage: Storage, cfg: Config) -> Dispatcher:
    dp = Dispatcher()

    @dp.message(F.text | F.caption)
    async def on_text(message: Message) -> None:
        user = message.from_user
        text = message.text or message.caption
        # gspread синхронный — выполняем в отдельном потоке, чтобы не блокировать цикл событий.
        outcome = await asyncio.to_thread(
            process_message,
            text,
            user_id=user.id if user else None,
            username=user.username if user else None,
            storage=storage,
            tz_name=cfg.timezone,
            dedupe=cfg.dedupe,
        )
        log.info(
            "user=%s text=%r saved=%s duplicates=%s",
            user.id if user else None, text, outcome.saved, outcome.duplicates,
        )
        await message.answer(outcome.reply)

    @dp.message()
    async def on_other(message: Message) -> None:
        await message.answer("🤔 Пришлите email текстом, например: ivan@example.com")

    return dp


async def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    cfg = Config.load()
    if not cfg.bot_token:
        sys.exit("TELEGRAM_BOT_TOKEN не задан. Скопируйте .env.example в .env и вставьте токен от @BotFather.")
    storage = build_storage(
        cfg.storage,
        csv_path=str(cfg.csv_path),
        sheet_id=cfg.sheet_id,
        credentials_path=cfg.service_account_json,
    )
    log.info("Хранилище: %s; часовой пояс: %s; дедупликация: %s", storage.describe(), cfg.timezone, cfg.dedupe)
    bot = Bot(cfg.bot_token, default=DefaultBotProperties())
    dp = create_dispatcher(storage, cfg)
    me = await bot.get_me()
    log.info("Бот @%s запущен (long polling)", me.username)
    await bot.delete_webhook(drop_pending_updates=False)
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
