
import logging
logging.basicConfig(level=logging.INFO)
print("Importing app...")
try:
    from app.main import app
    print("App imported successfully.")
except Exception as e:
    print(f"CRASH during import: {e}")
    import traceback
    traceback.print_exc()
