// Mock Database - File-based storage as fallback for MongoDB
const fs = require('fs');
const path = require('path');

const DB_DIR = path.join(__dirname, 'mockdata');

// Ensure mockdata directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

class MockDB {
  constructor(collectionName) {
    this.collectionName = collectionName;
    this.filePath = path.join(DB_DIR, `${collectionName}.json`);
    this.initFile();
  }

  initFile() {
    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, JSON.stringify([], null, 2));
    }
  }

  readData() {
    try {
      const data = fs.readFileSync(this.filePath, 'utf8');
      return JSON.parse(data);
    } catch (err) {
      return [];
    }
  }

  writeData(data) {
    fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2));
  }

  insertOne(doc) {
    const data = this.readData();
    doc._id = Date.now().toString();
    data.push(doc);
    this.writeData(data);
    return { insertedId: doc._id };
  }

  find(query = {}) {
    const data = this.readData();
    return data.filter(doc => {
      for (const key in query) {
        if (doc[key] !== query[key]) return false;
      }
      return true;
    });
  }

  findOne(query = {}) {
    const results = this.find(query);
    return results[0] || null;
  }

  findById(id) {
    return this.findOne({ _id: id });
  }

  updateOne(query, updateData) {
    const data = this.readData();
    const index = data.findIndex(doc => {
      for (const key in query) {
        if (doc[key] !== query[key]) return false;
      }
      return true;
    });

    if (index !== -1) {
      data[index] = { ...data[index], ...updateData };
      this.writeData(data);
      return { modifiedCount: 1 };
    }
    return { modifiedCount: 0 };
  }

  deleteOne(query) {
    const data = this.readData();
    const index = data.findIndex(doc => {
      for (const key in query) {
        if (doc[key] !== query[key]) return false;
      }
      return true;
    });

    if (index !== -1) {
      data.splice(index, 1);
      this.writeData(data);
      return { deletedCount: 1 };
    }
    return { deletedCount: 0 };
  }

  deleteMany(query) {
    const data = this.readData();
    const filtered = data.filter(doc => {
      for (const key in query) {
        if (doc[key] === query[key]) return false;
      }
      return true;
    });

    const deletedCount = data.length - filtered.length;
    this.writeData(filtered);
    return { deletedCount };
  }

  countDocuments(query = {}) {
    return this.find(query).length;
  }
}

module.exports = MockDB;
