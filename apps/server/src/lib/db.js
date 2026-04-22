import crypto from "crypto";
import mongoose from "mongoose";
const DEFAULT_MONGODB_URI = "mongodb://127.0.0.1:27017/cavista";
const MONGODB_URI = process.env.MONGODB_URI || DEFAULT_MONGODB_URI;
mongoose.set("strictQuery", true);
let connectionPromise = null;
export async function connectDatabase() {
    if (mongoose.connection.readyState === 1)
        return mongoose.connection;
    if (!connectionPromise) {
        connectionPromise = mongoose.connect(MONGODB_URI, {
            serverSelectionTimeoutMS: 10000,
        }).then(async (mongooseInstance) => {
            // Explicitly create collections so they show up in Mongo Compass even if empty
            for (const model of Object.values(mongooseInstance.models)) {
                try {
                    await model.createCollection();
                } catch (e) {
                    // Ignore 'NamespaceExists' error which means the collection is already there
                    if (e.code !== 48 && !e.message?.includes("already exists")) {
                        console.error(`Failed to pre-create collection for ${model.modelName}:`, e);
                    }
                }
            }
            return mongooseInstance;
        });
    }
    return connectionPromise;
}
function createId() {
    return crypto.randomUUID();
}
function optionalUniqueString() {
    return {
        type: String,
        set: (value) => (value === null || value === "" ? undefined : value),
        index: { unique: true, sparse: true },
    };
}
function baseIdField() {
    return {
        type: String,
        default: createId,
        unique: true,
        index: true,
    };
}
function schemaOptions(timestamps = true) {
    const transform = (_doc, ret) => {
        delete ret._id;
        delete ret.__v;
        return ret;
    };
    return {
        timestamps,
        versionKey: false,
        toJSON: { virtuals: false, transform },
        toObject: { virtuals: false, transform },
    };
}
const UserSchema = new mongoose.Schema({
    id: baseIdField(),
    name: { type: String, required: true },
    role: { type: String, enum: ["NURSE", "DOCTOR", "PATIENT"], required: true },
    aadhaarNumber: optionalUniqueString(),
    phone: String,
    email: String,
    specialization: String,
    photoUrl: String,
    dob: Date,
    gender: String,
    bloodGroup: String,
    emergencyContact: String,
    createdAt: { type: Date, default: Date.now },
}, schemaOptions({ createdAt: true, updatedAt: false }));
const PatientSchema = new mongoose.Schema({
    id: baseIdField(),
    name: { type: String, required: true },
    aadhaarNumber: optionalUniqueString(),
    dob: Date,
    gender: { type: String, required: true, default: "Unknown" },
    phone: String,
    bloodGroup: String,
    emergencyContact: String,
    photoUrl: String,
    status: {
        type: String,
        enum: ["WAITING", "IN_CONSULT", "UNDER_TREATMENT", "CURED", "EMERGENCY"],
        default: "WAITING",
        index: true,
    },
    consultSummary: String,
    createdBy: { type: String, required: true },
}, schemaOptions(true));
const VitalsSchema = new mongoose.Schema({
    id: baseIdField(),
    patientId: { type: String, required: true, unique: true, index: true },
    bloodPressure: String,
    heartRate: Number,
    temperature: Number,
    oxygenSat: Number,
    bloodGlucose: Number,
    weight: Number,
    height: Number,
    symptoms: String,
    notes: String,
    recordedAt: { type: Date, default: Date.now },
}, schemaOptions(false));
const ConsultSchema = new mongoose.Schema({
    id: baseIdField(),
    patientId: { type: String, required: true, index: true },
    doctorId: { type: String, required: true, index: true },
    transcript: String,
    soapSubjective: String,
    soapObjective: String,
    soapAssessment: String,
    soapPlan: String,
    icdCodes: String,
    patientSummary: String,
    followUpDate: Date,
    finalized: { type: Boolean, default: false, index: true },
    isFollowUp: { type: Boolean, default: false },
    progressNote: String,
    prescription: String,
    symptoms: String,
    fulfilledFollowUpId: String,
}, schemaOptions(true));
const ConditionSchema = new mongoose.Schema({
    id: baseIdField(),
    patientId: { type: String, required: true, index: true },
    code: String,
    system: String,
    display: String,
    clinicalStatus: String,
}, schemaOptions(true));
const MedicationSchema = new mongoose.Schema({
    id: baseIdField(),
    patientId: { type: String, required: true, index: true },
    consultId: { type: String, index: true },
    drugName: String,
    dosage: String,
    frequency: String,
    route: String,
    startDate: { type: Date, default: Date.now },
    endDate: Date,
    prescriberId: String,
    notes: String,
}, schemaOptions(true));
const AuditLogSchema = new mongoose.Schema({
    id: baseIdField(),
    userId: { type: String, required: true, index: true },
    action: { type: String, required: true },
    resourceType: { type: String, required: true },
    resourceId: String,
    details: String,
    timestamp: { type: Date, default: Date.now },
}, schemaOptions(false));
const AppointmentSchema = new mongoose.Schema({
    id: baseIdField(),
    patientId: { type: String, required: true, index: true },
    doctorId: String,
    doctorName: String,
    type: { type: String, enum: ["followUpCall", "inClinic", "videoConsultation"], required: true },
    reason: String,
    symptoms: String,
    preferredDate: { type: Date, required: true, index: true },
    timeSlot: { type: String, required: true },
    mobile: { type: String, required: true },
    status: { type: String, enum: ["pending", "confirmed", "completed", "cancelled"], default: "pending" },
    roomId: String,
    videoLink: String,
}, schemaOptions(true));
const FollowUpSchema = new mongoose.Schema({
    id: baseIdField(),
    patientId: { type: String, required: true, index: true },
    doctorId: { type: String, required: true, index: true },
    baseConsultId: { type: String, required: true },
    followUpDate: { type: Date, required: true, index: true },
    status: { type: String, enum: ["PENDING", "COMPLETED", "CANCELLED"], default: "PENDING" },
    notes: String,
}, schemaOptions(true));
const FollowUpCallSchema = new mongoose.Schema({
    id: baseIdField(),
    patientId: { type: String, required: true, index: true },
    consultId: { type: String, required: true, index: true },
    initiatedBy: { type: String, required: true },
    status: {
        type: String,
        enum: ["scheduled", "in_progress", "completed", "failed", "cancelled"],
        default: "scheduled",
        index: true,
    },
    transcript: String,
    summary: String,
    structuredFindings: mongoose.Schema.Types.Mixed,
    urgencyLevel: {
        type: String,
        enum: ["none", "low", "medium", "high", "critical"],
        default: "none",
        index: true,
    },
    scheduledAt: Date,
    startedAt: Date,
    completedAt: Date,
    durationSeconds: Number,
}, schemaOptions(true));
const models = {
    user: mongoose.models.User || mongoose.model("User", UserSchema),
    patient: mongoose.models.Patient || mongoose.model("Patient", PatientSchema),
    vitals: mongoose.models.Vitals || mongoose.model("Vitals", VitalsSchema),
    consult: mongoose.models.Consult || mongoose.model("Consult", ConsultSchema),
    condition: mongoose.models.Condition || mongoose.model("Condition", ConditionSchema),
    medication: mongoose.models.Medication || mongoose.model("Medication", MedicationSchema),
    auditLog: mongoose.models.AuditLog || mongoose.model("AuditLog", AuditLogSchema),
    appointment: mongoose.models.Appointment || mongoose.model("Appointment", AppointmentSchema),
    followUp: mongoose.models.FollowUp || mongoose.model("FollowUp", FollowUpSchema),
    followUpCall: mongoose.models.FollowUpCall || mongoose.model("FollowUpCall", FollowUpCallSchema),
};
function normalizeDocument(doc) {
    if (!doc)
        return null;
    const plain = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
    delete plain._id;
    delete plain.__v;
    return plain;
}
function cleanUndefined(value) {
    if (Array.isArray(value))
        return value.map(cleanUndefined);
    if (!value || value instanceof Date || typeof value !== "object")
        return value;
    const cleaned = {};
    for (const [key, entry] of Object.entries(value)) {
        if (entry !== undefined)
            cleaned[key] = cleanUndefined(entry);
    }
    return cleaned;
}
function modelFor(name) {
    return models[name];
}
function relationModelName(modelName, relationName) {
    const relations = {
        patient: {
            vitals: "vitals",
            consults: "consult",
            conditions: "condition",
            medications: "medication",
            appointments: "appointment",
            followUps: "followUp",
            followUpCalls: "followUpCall",
        },
        consult: {
            patient: "patient",
            medications: "medication",
            followUpCalls: "followUpCall",
        },
        appointment: { patient: "patient" },
        followUp: {
            patient: "patient",
            fulfillingConsults: "consult",
        },
        followUpCall: {
            patient: "patient",
            consult: "consult",
        },
        vitals: { patient: "patient" },
        condition: { patient: "patient" },
        medication: {
            patient: "patient",
            consult: "consult",
        },
    };
    return relations[modelName]?.[relationName] || null;
}
function relationKeysFromSelect(modelName, select) {
    if (!select)
        return {};
    const relationSpec = {};
    for (const [key, value] of Object.entries(select)) {
        if (value && relationModelName(modelName, key)) {
            relationSpec[key] = value;
        }
    }
    return relationSpec;
}
function applySelect(record, select) {
    if (!record || !select)
        return record;
    const selected = {};
    for (const [key, value] of Object.entries(select)) {
        if (value)
            selected[key] = record[key];
    }
    return selected;
}
function applyOrder(query, orderBy) {
    if (!orderBy)
        return query;
    const sort = {};
    for (const [field, direction] of Object.entries(orderBy)) {
        sort[field] = direction === "desc" ? -1 : 1;
    }
    return query.sort(sort);
}
function mergeFieldQuery(query, field, condition) {
    if (!query[field] || typeof query[field] !== "object" || query[field] instanceof Date) {
        query[field] = condition;
        return;
    }
    query[field] = { ...query[field], ...condition };
}
async function buildMongoQuery(modelName, where = {}) {
    const query = {};
    if (!where)
        return query;
    for (const [key, value] of Object.entries(where)) {
        if (value === undefined)
            continue;
        if (key === "AND" && Array.isArray(value)) {
            query.$and = await Promise.all(value.map((item) => buildMongoQuery(modelName, item)));
            continue;
        }
        if (key === "OR" && Array.isArray(value)) {
            query.$or = await Promise.all(value.map((item) => buildMongoQuery(modelName, item)));
            continue;
        }
        if (modelName === "consult" && key === "patient" && value && typeof value === "object") {
            const patientQuery = await buildMongoQuery("patient", value);
            const patientIds = await modelFor("patient").find(patientQuery).distinct("id");
            mergeFieldQuery(query, "patientId", { $in: patientIds });
            continue;
        }
        if (modelName === "consult" && key === "followUpCalls" && value?.none !== undefined) {
            const callQuery = await buildMongoQuery("followUpCall", value.none || {});
            const consultIdsWithCalls = await modelFor("followUpCall").find(callQuery).distinct("consultId");
            mergeFieldQuery(query, "id", { $nin: consultIdsWithCalls });
            continue;
        }
        if (value && typeof value === "object" && !(value instanceof Date) && !Array.isArray(value)) {
            const operatorQuery = {};
            if ("in" in value)
                operatorQuery.$in = value.in;
            if ("notIn" in value)
                operatorQuery.$nin = value.notIn;
            if ("gte" in value)
                operatorQuery.$gte = value.gte;
            if ("lte" in value)
                operatorQuery.$lte = value.lte;
            if ("gt" in value)
                operatorQuery.$gt = value.gt;
            if ("lt" in value)
                operatorQuery.$lt = value.lt;
            if ("not" in value)
                operatorQuery.$ne = value.not;
            query[key] = Object.keys(operatorQuery).length ? operatorQuery : value;
            continue;
        }
        query[key] = value;
    }
    return query;
}
async function relationOne(modelName, where, spec) {
    if (spec === false)
        return undefined;
    const args = spec && typeof spec === "object" ? spec : {};
    return db[modelName].findFirst({ ...args, where });
}
async function relationMany(modelName, where, spec) {
    if (spec === false)
        return undefined;
    const args = spec && typeof spec === "object" ? spec : {};
    return db[modelName].findMany({ ...args, where });
}
async function attachRelations(modelName, record, relationSpec) {
    if (!record || !relationSpec || !Object.keys(relationSpec).length)
        return record;
    const next = { ...record };
    for (const [relationName, spec] of Object.entries(relationSpec)) {
        if (!spec)
            continue;
        if (modelName === "patient" && relationName === "vitals") {
            next.vitals = await relationOne("vitals", { patientId: record.id }, spec);
        }
        else if (modelName === "patient" && relationName === "consults") {
            next.consults = await relationMany("consult", { patientId: record.id }, spec);
        }
        else if (modelName === "patient" && relationName === "conditions") {
            next.conditions = await relationMany("condition", { patientId: record.id }, spec);
        }
        else if (modelName === "patient" && relationName === "medications") {
            next.medications = await relationMany("medication", { patientId: record.id }, spec);
        }
        else if (modelName === "patient" && relationName === "appointments") {
            next.appointments = await relationMany("appointment", { patientId: record.id }, spec);
        }
        else if (modelName === "patient" && relationName === "followUps") {
            next.followUps = await relationMany("followUp", { patientId: record.id }, spec);
        }
        else if (modelName === "patient" && relationName === "followUpCalls") {
            next.followUpCalls = await relationMany("followUpCall", { patientId: record.id }, spec);
        }
        else if (modelName === "consult" && relationName === "patient") {
            next.patient = await relationOne("patient", { id: record.patientId }, spec);
        }
        else if (modelName === "consult" && relationName === "medications") {
            next.medications = await relationMany("medication", { consultId: record.id }, spec);
        }
        else if (modelName === "consult" && relationName === "followUpCalls") {
            next.followUpCalls = await relationMany("followUpCall", { consultId: record.id }, spec);
        }
        else if (modelName === "appointment" && relationName === "patient") {
            next.patient = await relationOne("patient", { id: record.patientId }, spec);
        }
        else if (modelName === "followUp" && relationName === "patient") {
            next.patient = await relationOne("patient", { id: record.patientId }, spec);
        }
        else if (modelName === "followUp" && relationName === "fulfillingConsults") {
            next.fulfillingConsults = await relationMany("consult", { fulfilledFollowUpId: record.id }, spec);
        }
        else if (modelName === "followUpCall" && relationName === "patient") {
            next.patient = await relationOne("patient", { id: record.patientId }, spec);
        }
        else if (modelName === "followUpCall" && relationName === "consult") {
            next.consult = await relationOne("consult", { id: record.consultId }, spec);
        }
        else if (modelName === "vitals" && relationName === "patient") {
            next.patient = await relationOne("patient", { id: record.patientId }, spec);
        }
        else if (modelName === "condition" && relationName === "patient") {
            next.patient = await relationOne("patient", { id: record.patientId }, spec);
        }
        else if (modelName === "medication" && relationName === "patient") {
            next.patient = await relationOne("patient", { id: record.patientId }, spec);
        }
        else if (modelName === "medication" && relationName === "consult") {
            next.consult = await relationOne("consult", { id: record.consultId }, spec);
        }
    }
    return next;
}
function splitNestedWrites(modelName, data = {}) {
    const nestedKeys = Object.keys(data).filter((key) => relationModelName(modelName, key));
    const nested = {};
    const scalar = { ...data };
    for (const key of nestedKeys) {
        nested[key] = scalar[key];
        delete scalar[key];
    }
    return { scalar: cleanUndefined(scalar), nested };
}
async function applyNestedWrites(modelName, record, nested) {
    if (!record || !nested || !Object.keys(nested).length)
        return;
    if (modelName === "patient" && nested.vitals) {
        const vitalsWrite = nested.vitals;
        if (vitalsWrite.create) {
            await db.vitals.create({
                data: { ...vitalsWrite.create, patientId: record.id },
            });
        }
        if (vitalsWrite.upsert) {
            const existing = await db.vitals.findUnique({
                where: { patientId: record.id },
            });
            const payload = existing ? vitalsWrite.upsert.update : vitalsWrite.upsert.create;
            await db.vitals.upsert({
                where: { patientId: record.id },
                update: { ...payload, patientId: record.id },
                create: { ...payload, patientId: record.id },
            });
        }
    }
}
function toDuplicateKeyError(error) {
    if (error?.code !== 11000)
        return error;
    const duplicate = new Error("Unique constraint failed");
    duplicate.code = "P2002";
    duplicate.meta = {
        target: Object.keys(error.keyPattern || error.keyValue || {}),
    };
    return duplicate;
}
class MongoDelegate {
    constructor(modelName, model) {
        this.modelName = modelName;
        this.model = model;
    }
    async shape(record, args = {}) {
        const normalized = normalizeDocument(record);
        if (!normalized)
            return null;
        const selectedRelations = relationKeysFromSelect(this.modelName, args.select);
        const relationSpec = args.include || selectedRelations;
        const withRelations = await attachRelations(this.modelName, normalized, relationSpec);
        return applySelect(withRelations, args.select);
    }
    async findUnique(args = {}) {
        await connectDatabase();
        const where = cleanUndefined(args.where || {});
        if (!Object.keys(where).length)
            return null;
        const query = await buildMongoQuery(this.modelName, where);
        const doc = await this.model.findOne(query);
        return this.shape(doc, args);
    }
    async findUniqueOrThrow(args = {}) {
        const result = await this.findUnique(args);
        if (!result) {
            throw new Error(`${this.modelName} record not found`);
        }
        return result;
    }
    async findFirst(args = {}) {
        const list = await this.findMany({ ...args, take: 1 });
        return list[0] || null;
    }
    async findMany(args = {}) {
        await connectDatabase();
        const query = await buildMongoQuery(this.modelName, args.where || {});
        let cursor = this.model.find(query);
        cursor = applyOrder(cursor, args.orderBy);
        if (args.skip)
            cursor = cursor.skip(args.skip);
        if (args.take)
            cursor = cursor.limit(args.take);
        const docs = await cursor.exec();
        return Promise.all(docs.map((doc) => this.shape(doc, args)));
    }
    async count(args = {}) {
        await connectDatabase();
        const query = await buildMongoQuery(this.modelName, args.where || {});
        return this.model.countDocuments(query);
    }
    async create(args = {}) {
        await connectDatabase();
        const { scalar, nested } = splitNestedWrites(this.modelName, args.data || {});
        try {
            const doc = await this.model.create(scalar);
            const record = normalizeDocument(doc);
            await applyNestedWrites(this.modelName, record, nested);
            return this.findUnique({ where: { id: record.id }, include: args.include, select: args.select });
        }
        catch (error) {
            throw toDuplicateKeyError(error);
        }
    }
    async update(args = {}) {
        await connectDatabase();
        const where = cleanUndefined(args.where || {});
        const { scalar, nested } = splitNestedWrites(this.modelName, args.data || {});
        const query = await buildMongoQuery(this.modelName, where);
        try {
            let doc = await this.model.findOne(query);
            if (!doc) {
                throw new Error(`${this.modelName} record not found`);
            }
            if (Object.keys(scalar).length) {
                doc = await this.model.findOneAndUpdate(query, { $set: scalar }, {
                    new: true,
                    runValidators: true,
                });
            }
            const record = normalizeDocument(doc);
            await applyNestedWrites(this.modelName, record, nested);
            return this.findUnique({ where: { id: record.id }, include: args.include, select: args.select });
        }
        catch (error) {
            throw toDuplicateKeyError(error);
        }
    }
    async upsert(args = {}) {
        await connectDatabase();
        const existing = await this.findUnique({ where: args.where });
        if (existing) {
            return this.update({
                where: args.where,
                data: args.update || {},
                include: args.include,
                select: args.select,
            });
        }
        return this.create({
            data: args.create || {},
            include: args.include,
            select: args.select,
        });
    }
}
export const db = {
    user: new MongoDelegate("user", models.user),
    patient: new MongoDelegate("patient", models.patient),
    vitals: new MongoDelegate("vitals", models.vitals),
    consult: new MongoDelegate("consult", models.consult),
    condition: new MongoDelegate("condition", models.condition),
    medication: new MongoDelegate("medication", models.medication),
    auditLog: new MongoDelegate("auditLog", models.auditLog),
    appointment: new MongoDelegate("appointment", models.appointment),
    followUp: new MongoDelegate("followUp", models.followUp),
    followUpCall: new MongoDelegate("followUpCall", models.followUpCall),
    $disconnect: () => mongoose.disconnect(),
};

