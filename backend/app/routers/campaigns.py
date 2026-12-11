from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Campaign, KnowledgeDoc, Product
from ..schemas import (
    CampaignCreate,
    CampaignOut,
    CampaignUpdate,
    KnowledgeDocCreate,
    KnowledgeDocOut,
    ProductOut,
    ProductUpdate,
)

router = APIRouter(prefix="/api", tags=["Campaigns, Products & Knowledge Base"])


@router.get("/campaigns", response_model=list[CampaignOut])
def list_campaigns(db: Session = Depends(get_db)):
    return db.query(Campaign).order_by(Campaign.id.desc()).all()


@router.post("/campaigns", response_model=CampaignOut)
def create_campaign(payload: CampaignCreate, db: Session = Depends(get_db)):
    campaign = Campaign(**payload.model_dump(), is_active=True)
    db.add(campaign)
    db.commit()
    db.refresh(campaign)
    return campaign


@router.patch("/campaigns/{campaign_id}", response_model=CampaignOut)
def update_campaign(
    campaign_id: int, payload: CampaignUpdate, db: Session = Depends(get_db)
):
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    for key, val in payload.model_dump(exclude_unset=True).items():
        setattr(campaign, key, val)
    db.commit()
    db.refresh(campaign)
    return campaign


@router.get("/products", response_model=list[ProductOut])
def list_products(db: Session = Depends(get_db)):
    return db.query(Product).order_by(Product.id.asc()).all()


@router.get("/products/{slug}", response_model=ProductOut)
def get_product_by_slug(slug: str, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.slug == slug).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.patch("/products/{product_id}", response_model=ProductOut)
def update_product(
    product_id: int, payload: ProductUpdate, db: Session = Depends(get_db)
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    for key, val in payload.model_dump(exclude_unset=True).items():
        setattr(product, key, val)
    db.commit()
    db.refresh(product)
    return product


@router.get("/knowledge-base", response_model=list[KnowledgeDocOut])
def list_knowledge_docs(
    product_id: int | None = None, db: Session = Depends(get_db)
):
    q = db.query(KnowledgeDoc)
    if product_id is not None:
        q = q.filter(KnowledgeDoc.product_id == product_id)
    return q.order_by(KnowledgeDoc.id.desc()).all()


@router.post("/knowledge-base", response_model=KnowledgeDocOut)
def create_knowledge_doc(
    payload: KnowledgeDocCreate, db: Session = Depends(get_db)
):
    product = db.query(Product).filter(Product.id == payload.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    doc = KnowledgeDoc(**payload.model_dump())
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc


@router.delete("/knowledge-base/{doc_id}")
def delete_knowledge_doc(doc_id: int, db: Session = Depends(get_db)):
    doc = db.query(KnowledgeDoc).filter(KnowledgeDoc.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    db.delete(doc)
    db.commit()
    return {"deleted": True, "id": doc_id}
