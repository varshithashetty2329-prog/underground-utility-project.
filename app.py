import streamlit as st
import cv2
import numpy as np
import pandas as pd
import matplotlib

st.title("Underground Utility Project - Setup Check")
st.write("OpenCV version:", cv2.__version__)
st.write("NumPy version:", np.__version__)
st.write("Pandas version:", pd.__version__)
st.write("Matplotlib version:", matplotlib.__version__)

try:
    import ultralytics
    st.success("Ultralytics version: " + ultralytics.__version__)
except Exception as e:
    st.error("Ultralytics import failed: " + str(e))