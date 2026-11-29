from sqlalchemy import DateTime, create_engine, inspect, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase

DATABASE_URL = "sqlite:///./lavash.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    pass


def migrate() -> None:
    """Eski bazaga yangi ustunlarni qo'shadi, ma'lumotlar saqlanib qoladi.

    create_all() faqat yangi JADVALLARni yaratadi, mavjud jadvalga ustun qo'shmaydi.
    Shuning uchun modelda bor, lekin bazada yo'q ustunlarni ALTER TABLE bilan qo'shamiz.
    """
    insp = inspect(engine)
    with engine.begin() as conn:
        for table in Base.metadata.sorted_tables:
            if not insp.has_table(table.name):
                continue
            existing = {c["name"] for c in insp.get_columns(table.name)}
            for col in table.columns:
                if col.name in existing:
                    continue
                ddl = (
                    f'ALTER TABLE "{table.name}" ADD COLUMN "{col.name}" '
                    f"{col.type.compile(engine.dialect)}"
                )
                default = col.default
                value = default.arg if default is not None and default.is_scalar else None
                if isinstance(value, bool):
                    ddl += f" DEFAULT {int(value)}"
                elif isinstance(value, (int, float)):
                    ddl += f" DEFAULT {value}"
                elif isinstance(value, str):
                    ddl += " DEFAULT '" + value.replace("'", "''") + "'"
                conn.execute(text(ddl))
                # Vaqt ustuni (masalan users.created_at): eski qatorlarga hozirgi vaqt (UTC)
                if isinstance(col.type, DateTime):
                    conn.execute(
                        text(f'UPDATE "{table.name}" SET "{col.name}" = CURRENT_TIMESTAMP '
                             f'WHERE "{col.name}" IS NULL')
                    )


def get_db():
    """Har bir so'rov uchun alohida DB sessiya (dependency)."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
