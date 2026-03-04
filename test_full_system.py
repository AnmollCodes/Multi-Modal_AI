
import os
import sys
import logging
import asyncio
from PIL import Image, ImageDraw, ImageFont

# Add project root to sys.path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.orchestrator import Orchestrator

# Setup Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("TestPipeline")

def create_dummy_image(filename="test_doc.jpg"):
    """Creates a dummy image with some text for testing."""
    img = Image.new('RGB', (800, 1000), color='white')
    d = ImageDraw.Draw(img)
    
    # Draw simple text (simulating a document)
    d.text((100, 100), "INVOICE #12345", fill='black')
    d.text((100, 150), "Total Amount: $500.00", fill='black')
    d.text((100, 200), "Date: 2023-10-27", fill='black')
    
    # Draw a box (simulating a figure/table)
    d.rectangle([100, 300, 700, 600], outline="black", width=2)
    d.text((110, 310), "Figure 1: Quarterly Earnings", fill='black')
    
    img.save(filename)
    return filename

def test_pipeline():
    logger.info("--- Starting Full Pipeline Test ---")
    
    # 1. Create Dummy Data
    filename = create_dummy_image()
    filepath = os.path.abspath(filename)
    logger.info(f"Created dummy file: {filepath}")
    
    try:
        # 2. Initialize Orchestrator
        orchestrator = Orchestrator()
        logger.info("Orchestrator Initialized.")
        
        # 3. Run Processing
        # This calls Vision -> Text -> Fusion -> Validation -> Synthesis
        result = orchestrator.process_document(filepath, filename)
        
        # 4. Validations
        logger.info("Processing Complete. Validating Output Structure...")
        
        assert "document_id" in result, "Missing document_id"
        assert "pages" in result, "Missing pages"
        assert len(result["pages"]) > 0, "No pages returned"
        
        # Check Regions
        regions = result["pages"][0]["regions"]
        logger.info(f"Found {len(regions)} regions.")
        
        # Check LLM/Fallback Output
        summary = result.get("document_summary", {})
        logger.info(f"Summary High Level: {summary.get('high_level_summary')}")
        
        if "Rule-Based" in summary.get("high_level_summary", ""):
            logger.warning("Pipeline fell back to Rule-Based Synthesis (LLM might be failing or key missing).")
        else:
            logger.info("LLM Synthesis appears successful.")
            
        logger.info("✅ TEST PASSED: Pipeline ran from end-to-end without crashing.")
        return True

    except Exception as e:
        logger.error(f"❌ TEST FAILED: Pipeline crashed with error: {e}")
        import traceback
        traceback.print_exc()
        return False
    finally:
        # Cleanup
        if os.path.exists(filename):
            os.remove(filename)

if __name__ == "__main__":
    test_pipeline()
