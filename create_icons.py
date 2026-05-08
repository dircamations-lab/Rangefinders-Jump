#!/usr/bin/env python3

# Create simple icon files using Python's built-in libraries
import base64

# Create a simple blue square as placeholder icon data
# This is a minimal PNG file (1x1 blue pixel)
blue_png_data = base64.b64decode(b'''
iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8
/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==
''')

# Write the icon files
with open('icon-192.png', 'wb') as f:
    f.write(blue_png_data)

with open('icon-512.png', 'wb') as f:
    f.write(blue_png_data)

print("Icon files created successfully")
