from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone

# Import models
from models import (
    User, UserCreate,
    Customer, CustomerCreate,
    Bill, BillCreate,
    CompanyProfile, CompanyProfileUpdate,
    Notification, NotificationCreate
)


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'billing_db')]

# Collections
users_collection = db['users']
customers_collection = db['customers']
bills_collection = db['bills']
company_collection = db['company']
notifications_collection = db['notifications']

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")  # Ignore MongoDB's _id field
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Hello World"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    
    # Convert to dict and serialize datetime to ISO string for MongoDB
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    _ = await db.status_checks.insert_one(doc)
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    # Exclude MongoDB's _id field from the query results
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    
    # Convert ISO string timestamps back to datetime objects
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])
    
    return status_checks


# ==================== USER ENDPOINTS ====================

@api_router.post("/users", response_model=User)
async def create_user(user: UserCreate):
    user_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()
    
    user_dict = user.model_dump()
    user_dict['id'] = user_id
    user_dict['createdAt'] = created_at
    
    await users_collection.insert_one(user_dict)
    return User(**user_dict)


@api_router.get("/users", response_model=List[User])
async def get_users():
    users = await users_collection.find({}, {"_id": 0}).to_list(1000)
    return users


@api_router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    user = await users_collection.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@api_router.put("/users/{user_id}", response_model=User)
async def update_user(user_id: str, user: UserCreate):
    user_dict = user.model_dump()
    result = await users_collection.update_one(
        {"id": user_id},
        {"$set": user_dict}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    updated_user = await users_collection.find_one({"id": user_id}, {"_id": 0})
    return User(**updated_user)


@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str):
    result = await users_collection.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted successfully"}


# ==================== CUSTOMER ENDPOINTS ====================

@api_router.post("/customers", response_model=Customer)
async def create_customer(customer: CustomerCreate):
    customer_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()
    
    customer_dict = customer.model_dump()
    customer_dict['id'] = customer_id
    customer_dict['createdAt'] = created_at
    
    await customers_collection.insert_one(customer_dict)
    return Customer(**customer_dict)


@api_router.get("/customers", response_model=List[Customer])
async def get_customers():
    customers = await customers_collection.find({}, {"_id": 0}).to_list(1000)
    return customers


@api_router.get("/customers/{customer_id}", response_model=Customer)
async def get_customer(customer_id: str):
    customer = await customers_collection.find_one({"id": customer_id}, {"_id": 0})
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@api_router.put("/customers/{customer_id}", response_model=Customer)
async def update_customer(customer_id: str, customer: CustomerCreate):
    customer_dict = customer.model_dump()
    result = await customers_collection.update_one(
        {"id": customer_id},
        {"$set": customer_dict}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    updated_customer = await customers_collection.find_one({"id": customer_id}, {"_id": 0})
    return Customer(**updated_customer)


@api_router.delete("/customers/{customer_id}")
async def delete_customer(customer_id: str):
    result = await customers_collection.delete_one({"id": customer_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Customer not found")
    return {"message": "Customer deleted successfully"}


# ==================== BILL ENDPOINTS ====================

@api_router.post("/bills", response_model=Bill)
async def create_bill(bill: BillCreate):
    bill_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()
    
    bill_dict = bill.model_dump()
    bill_dict['id'] = bill_id
    bill_dict['createdAt'] = created_at
    
    await bills_collection.insert_one(bill_dict)
    return Bill(**bill_dict)


@api_router.get("/bills", response_model=List[Bill])
async def get_bills():
    bills = await bills_collection.find({}, {"_id": 0}).to_list(1000)
    return bills


@api_router.get("/bills/{bill_id}", response_model=Bill)
async def get_bill(bill_id: str):
    bill = await bills_collection.find_one({"id": bill_id}, {"_id": 0})
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    return bill


@api_router.get("/bills/number/{bill_number}", response_model=Bill)
async def get_bill_by_number(bill_number: str):
    bill = await bills_collection.find_one({"billNumber": bill_number}, {"_id": 0})
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    return bill


@api_router.put("/bills/{bill_id}", response_model=Bill)
async def update_bill(bill_id: str, bill: BillCreate):
    bill_dict = bill.model_dump()
    result = await bills_collection.update_one(
        {"id": bill_id},
        {"$set": bill_dict}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Bill not found")
    
    updated_bill = await bills_collection.find_one({"id": bill_id}, {"_id": 0})
    return Bill(**updated_bill)


@api_router.delete("/bills/{bill_id}")
async def delete_bill(bill_id: str):
    result = await bills_collection.delete_one({"id": bill_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Bill not found")
    return {"message": "Bill deleted successfully"}


# ==================== COMPANY PROFILE ENDPOINTS ====================

@api_router.get("/company", response_model=CompanyProfile)
async def get_company_profile():
    company = await company_collection.find_one({}, {"_id": 0})
    if not company:
        # Return default company profile
        return CompanyProfile(
            name="ECO PEST SOLUTIONS",
            gstNumber="29DYSPM4565D2ZS",
            sacCode="998531",
            phone=["9731066971", "9481566971", "9663996594"],
            email="mge.ecopestsolutions@gmail.com",
            website="www.ecopestsolutions.org",
            address="No. 281, 3rd Floor, 3rd Main, 4th Cross, B-Block, Vijayanandanagar, Nandini Layout Post, Bangalore-560096.",
            bankHolder="ECO PEST SOLUTIONS",
            bankName="State Bank of India",
            bankAccount="43207089599",
            ifscCode="SBIN0040257",
            micrCode="560002405",
            cgst=9,
            sgst=9,
            logo=""
        )
    return CompanyProfile(**company)


@api_router.put("/company", response_model=CompanyProfile)
async def update_company_profile(company: CompanyProfileUpdate):
    company_dict = {k: v for k, v in company.model_dump().items() if v is not None}
    
    await company_collection.update_one(
        {},
        {"$set": company_dict},
        upsert=True
    )
    
    updated_company = await company_collection.find_one({}, {"_id": 0})
    return CompanyProfile(**updated_company)


# ==================== NOTIFICATION ENDPOINTS ====================

@api_router.post("/notifications", response_model=Notification)
async def create_notification(notification: NotificationCreate):
    notification_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()
    
    notification_dict = notification.model_dump()
    notification_dict['id'] = notification_id
    notification_dict['createdAt'] = created_at
    notification_dict['read'] = False
    
    await notifications_collection.insert_one(notification_dict)
    return Notification(**notification_dict)


@api_router.get("/notifications/{user_id}", response_model=List[Notification])
async def get_user_notifications(user_id: str):
    notifications = await notifications_collection.find(
        {"userId": user_id}, 
        {"_id": 0}
    ).sort("createdAt", -1).to_list(1000)
    return notifications


@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str):
    result = await notifications_collection.update_one(
        {"id": notification_id},
        {"$set": {"read": True}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"message": "Notification marked as read"}


@api_router.delete("/notifications/{user_id}")
async def clear_user_notifications(user_id: str):
    await notifications_collection.delete_many({"userId": user_id})
    return {"message": "All notifications cleared"}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()