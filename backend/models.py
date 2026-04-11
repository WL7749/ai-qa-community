from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, UniqueConstraint
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime


class QuestionTag(Base):
    __tablename__ = "question_tags"
    question_id = Column(Integer, ForeignKey("questions.id"), primary_key=True)
    tag_id = Column(Integer, ForeignKey("tags.id"), primary_key=True)


class Tag(Base):
    __tablename__ = "tags"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True)

    questions = relationship("Question", secondary="question_tags", back_populates="tags")


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    password_hash = Column(String)
    email = Column(String, unique=True, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    questions = relationship("Question", back_populates="user")
    answers = relationship("Answer", back_populates="user")
    votes = relationship("Vote", back_populates="user")
    favorites = relationship("Favorite", back_populates="user")
    question_favorites = relationship("QuestionFavorite", back_populates="user")
    comments = relationship("Comment", back_populates="user")
    question_likes = relationship("QuestionLike", backref="user")


class Question(Base):
    __tablename__ = "questions"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=True)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    user_id = Column(Integer, ForeignKey("users.id"))

    user = relationship("User", back_populates="questions")
    answers = relationship("Answer", back_populates="question", cascade="all, delete-orphan")
    tags = relationship("Tag", secondary="question_tags", back_populates="questions")
    comments = relationship("Comment", back_populates="question", cascade="all, delete-orphan")
    favorites = relationship("QuestionFavorite", back_populates="question", cascade="all, delete-orphan")
    likes = relationship("QuestionLike", backref="question", cascade="all, delete-orphan")


class Answer(Base):
    __tablename__ = "answers"
    id = Column(Integer, primary_key=True, index=True)
    content = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    question_id = Column(Integer, ForeignKey("questions.id"))
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    is_ai = Column(Boolean, default=False)

    question = relationship("Question", back_populates="answers")
    user = relationship("User", back_populates="answers")
    votes = relationship("Vote", back_populates="answer", cascade="all, delete-orphan")
    favorites = relationship("Favorite", back_populates="answer")


class Vote(Base):
    __tablename__ = "votes"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    answer_id = Column(Integer, ForeignKey("answers.id"))

    user = relationship("User", back_populates="votes")
    answer = relationship("Answer", back_populates="votes")

    __table_args__ = (
        UniqueConstraint("user_id", "answer_id", name="unique_user_answer_vote"),
    )


class Favorite(Base):
    __tablename__ = "favorites"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    answer_id = Column(Integer, ForeignKey("answers.id"))

    user = relationship("User", back_populates="favorites")
    answer = relationship("Answer", back_populates="favorites")

    __table_args__ = (
        UniqueConstraint("user_id", "answer_id", name="unique_user_answer_favorite"),
    )


class QuestionFavorite(Base):
    __tablename__ = "question_favorites"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    question_id = Column(Integer, ForeignKey("questions.id"))
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="question_favorites")
    question = relationship("Question", back_populates="favorites")

    __table_args__ = (
        UniqueConstraint("user_id", "question_id", name="unique_user_question_favorite"),
    )


class Comment(Base):
    __tablename__ = "comments"
    id = Column(Integer, primary_key=True, index=True)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    user_id = Column(Integer, ForeignKey("users.id"))
    question_id = Column(Integer, ForeignKey("questions.id"))

    user = relationship("User", back_populates="comments")
    question = relationship("Question", back_populates="comments")


class KnowledgeFile(Base):
    __tablename__ = "knowledge_files"
    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String)
    filepath = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)


class QuestionLike(Base):
    __tablename__ = "question_likes"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    question_id = Column(Integer, ForeignKey("questions.id"))
    created_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("user_id", "question_id", name="unique_user_question_like"),
    )