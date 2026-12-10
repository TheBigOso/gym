import sys, asyncio
sys.path.insert(0, '/home/claude/wt/walkthrough/tools')
from lib import dump
asyncio.run(dump(sys.argv[1], sys.argv[2], sys.argv[3:]))
