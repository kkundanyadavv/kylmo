from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from deepface import DeepFace

import base64
import tempfile
import os
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()


class ImageData(BaseModel):
    image: str


@app.get("/")
def home():
    return {"status": "AI Server Running"}


@app.post("/verify")
async def verify_gender(data: ImageData):

    if not data.image:
        raise HTTPException(
            status_code=400,
            detail="Image not provided"
        )

    try:


        if "," in data.image:
            img_data = data.image.split(",")[1]
        else:
            img_data = data.image

        decoded = base64.b64decode(img_data);

        temp_file = tempfile.NamedTemporaryFile(
            delete=False,
            suffix=".jpg"
        )

        temp_file.write(decoded)
        temp_file.close()

        temp_path = temp_file.name

        logger.info(f"Analyzing image from: {temp_path}")

        result = DeepFace.analyze(
            img_path=temp_path,
            actions=["gender"],
            enforce_detection=True
        )

        logger.info(f"DeepFace result: {result}")

        if not result or len(result) == 0:
            raise HTTPException(
                status_code=400,
                detail="Face not detected clearly"
            )

        gender = result[0].get("dominant_gender", "Unknown")
        
        logger.info(f"Detected gender: {gender}")

        if gender not in ["Man", "Woman"]:
            logger.warning(f"Invalid gender detected: {gender}")
            raise HTTPException(
                status_code=400,
                detail="Gender not recognized. Please try again."
            )

    except Exception as e:
        logger.error(f"Error during gender detection: {str(e)}")
        raise HTTPException(
            status_code=400,
            detail="Face not detected clearly"
        )

    finally:

        if "temp_path" in locals() and os.path.exists(temp_path):
            os.remove(temp_path)
            logger.info("Temporary image deleted")

    return {
        "success": True,
        "gender": gender
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
