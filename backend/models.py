from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
from datetime import datetime


# User Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    name: str
    email: str
    phone: str
    password: str
    role: str  # 'superior' or 'assistant'
    employeeId: str
    createdAt: str


class UserCreate(BaseModel):
    name: str
    email: str
    phone: str
    password: str
    role: str
    employeeId: str


# Customer Models
class Customer(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    name: str
    phone: Optional[str] = ""
    email: Optional[str] = ""
    address: Optional[str] = ""
    gstNumber: Optional[str] = ""
    createdAt: str
    createdBy: Optional[str] = ""


class CustomerCreate(BaseModel):
    name: str
    phone: Optional[str] = ""
    email: Optional[str] = ""
    address: Optional[str] = ""
    gstNumber: Optional[str] = ""
    createdBy: Optional[str] = ""


# Bill Row Models
class BillRow(BaseModel):
    description: str
    qty: int = 1
    rate: float
    amount: float
    visitType: Optional[str] = "Per Visit"
    visits: Optional[str] = "Per Visit"


# Bill Models
class Bill(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    billNumber: str
    type: str  # 'cashless' or 'tax'
    date: str
    serviceDate: Optional[str] = ""
    poNumber: Optional[str] = ""
    poDate: Optional[str] = ""
    remarks: Optional[str] = ""
    customerId: Optional[str] = ""
    customerName: str
    customerPhone: Optional[str] = ""
    customerEmail: Optional[str] = ""
    customerAddress: Optional[str] = ""
    customerGst: Optional[str] = ""
    rows: List[BillRow] = []
    subtotal: float
    cgst: float = 0
    sgst: float = 0
    cgstRate: float = 9
    sgstRate: float = 9
    grandTotal: float
    total: float
    status: str = "pending"  # 'pending', 'approved', 'rejected'
    createdBy: str
    createdAt: str
    verificationRequests: List[dict] = []


class BillCreate(BaseModel):
    billNumber: str
    type: str
    date: str
    serviceDate: Optional[str] = ""
    poNumber: Optional[str] = ""
    poDate: Optional[str] = ""
    remarks: Optional[str] = ""
    customerId: Optional[str] = ""
    customerName: str
    customerPhone: Optional[str] = ""
    customerEmail: Optional[str] = ""
    customerAddress: Optional[str] = ""
    customerGst: Optional[str] = ""
    rows: List[BillRow] = []
    subtotal: float
    cgst: float = 0
    sgst: float = 0
    cgstRate: float = 9
    sgstRate: float = 9
    grandTotal: float
    total: float
    status: str = "pending"
    createdBy: str
    verificationRequests: List[dict] = []


# Company Profile Models
class CompanyProfile(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    name: str
    gstNumber: str
    sacCode: str
    phone: List[str] = []
    email: str
    website: str
    address: str
    bankHolder: str
    bankName: str
    bankAccount: str
    ifscCode: str
    micrCode: str
    cgst: float = 9
    sgst: float = 9
    logo: Optional[str] = ""


class CompanyProfileUpdate(BaseModel):
    name: Optional[str] = None
    gstNumber: Optional[str] = None
    sacCode: Optional[str] = None
    phone: Optional[List[str]] = None
    email: Optional[str] = None
    website: Optional[str] = None
    address: Optional[str] = None
    bankHolder: Optional[str] = None
    bankName: Optional[str] = None
    bankAccount: Optional[str] = None
    ifscCode: Optional[str] = None
    micrCode: Optional[str] = None
    cgst: Optional[float] = None
    sgst: Optional[float] = None
    logo: Optional[str] = None


# Notification Models
class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    userId: str
    type: str
    message: str
    billNumber: Optional[str] = ""
    read: bool = False
    createdAt: str


class NotificationCreate(BaseModel):
    userId: str
    type: str
    message: str
    billNumber: Optional[str] = ""
