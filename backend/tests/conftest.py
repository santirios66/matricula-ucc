import sys
from pathlib import Path

# Permite correr pytest desde cualquier carpeta: pone backend/ en sys.path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
